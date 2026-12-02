FROM matrixdotorg/synapse:latest
USER root
RUN apt-get update && apt-get install -y --no-install-recommends python3-yaml \
  && rm -rf /var/lib/apt/lists/*
COPY start.sh /start-groundwork.sh
RUN chmod +x /start-groundwork.sh
USER 991
ENV SYNAPSE_SERVER_NAME=groundwork-matrix.fly.dev
ENV SYNAPSE_REPORT_STATS=no
ENTRYPOINT ["/start-groundwork.sh"]
