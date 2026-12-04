import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import { pollAnswers, polls, pollVotes } from "@/lib/db/schema";

export type PollInput = {
  question: string;
  answers: string[];
};

export async function createPollForPost(postId: string, input: PollInput) {
  const question = input.question.trim().slice(0, 280);
  const answers = input.answers
    .map((a) => a.trim().slice(0, 120))
    .filter(Boolean);
  if (!question) throw new Error("POLL_QUESTION_REQUIRED");
  if (answers.length < 2) throw new Error("POLL_ANSWERS_TOO_FEW");
  if (answers.length > 8) throw new Error("POLL_ANSWERS_TOO_MANY");

  const pollId = newId("poll");
  await db.insert(polls).values({ id: pollId, postId, question });
  await db.insert(pollAnswers).values(
    answers.map((answer, i) => ({
      id: newId("pans"),
      pollId,
      answer,
      position: i,
      voteCount: 0,
    })),
  );
  return getPollByPostId(postId, null);
}

export async function getPollByPostId(
  postId: string,
  viewerId: string | null,
) {
  const poll = await db.query.polls.findFirst({
    where: eq(polls.postId, postId),
  });
  if (!poll) return null;
  const answers = await db
    .select()
    .from(pollAnswers)
    .where(eq(pollAnswers.pollId, poll.id))
    .orderBy(asc(pollAnswers.position));

  let myVote: string | null = null;
  if (viewerId) {
    const vote = await db.query.pollVotes.findFirst({
      where: and(
        eq(pollVotes.pollId, poll.id),
        eq(pollVotes.userId, viewerId),
      ),
    });
    myVote = vote?.answerId ?? null;
  }

  return {
    id: poll.id,
    postId: poll.postId,
    question: poll.question,
    closed: poll.closed,
    answers: answers.map((a) => ({
      id: a.id,
      answer: a.answer,
      voteCount: a.voteCount,
      position: a.position,
    })),
    participationCount: answers.reduce((s, a) => s + a.voteCount, 0),
    myVote,
  };
}

export async function voteOnPoll(
  userId: string,
  pollId: string,
  answerId: string,
) {
  const poll = await db.query.polls.findFirst({
    where: eq(polls.id, pollId),
  });
  if (!poll) throw new Error("NOT_FOUND");
  if (poll.closed) throw new Error("POLL_CLOSED");

  const answer = await db.query.pollAnswers.findFirst({
    where: and(eq(pollAnswers.id, answerId), eq(pollAnswers.pollId, pollId)),
  });
  if (!answer) throw new Error("BAD_ANSWER");

  const existing = await db.query.pollVotes.findFirst({
    where: and(eq(pollVotes.pollId, pollId), eq(pollVotes.userId, userId)),
  });
  if (existing) {
    if (existing.answerId === answerId) {
      return getPollByPostId(poll.postId, userId);
    }
    await db
      .update(pollAnswers)
      .set({ voteCount: sql`GREATEST(${pollAnswers.voteCount} - 1, 0)` })
      .where(eq(pollAnswers.id, existing.answerId));
    await db
      .update(pollVotes)
      .set({ answerId })
      .where(
        and(eq(pollVotes.pollId, pollId), eq(pollVotes.userId, userId)),
      );
  } else {
    await db.insert(pollVotes).values({ pollId, userId, answerId });
  }
  await db
    .update(pollAnswers)
    .set({ voteCount: sql`${pollAnswers.voteCount} + 1` })
    .where(eq(pollAnswers.id, answerId));

  return getPollByPostId(poll.postId, userId);
}
