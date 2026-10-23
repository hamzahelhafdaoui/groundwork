import type { Metadata } from "next";

export const metadata: Metadata = { title: "Community guidelines" };

export default function GuidelinesPage() {
  return (
    <article className="px-4 py-6 article-prose">
      <h1>Community guidelines</h1>
      <p>
        Groundwork addresses harassment, doxxing, impersonation, threats,
        exploitation, spam, and fraud through explicit policies and proportionate
        actions.
      </p>
      <p>
        Controversial political advocacy, criticism of governments, or
        anti-colonial discussion is not treated as abuse merely because of
        political keywords.
      </p>
      <p>
        Automated tools may prioritize review or identify technical abuse
        patterns. They must not silently make irreversible decisions about
        political legitimacy or campaign honesty.
      </p>
      <p>
        Report volume alone does not trigger an automatic fraud label. Pending
        allegations are distinct from established findings. Appeals are
        available.
      </p>
    </article>
  );
}
