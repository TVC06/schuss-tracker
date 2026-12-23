FROM node:24-alpine
WORKDIR /app
ARG APP_NAME="Schuss tracker"
ENV APP_NAME=$APP_NAME DATA=/app/data
RUN mkdir data && chown node:node data
COPY public public
COPY server.mjs .
USER node
EXPOSE 3003
CMD ["node","server.mjs"]
