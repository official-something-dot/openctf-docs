FROM node:24-alpine AS development
ENV ASTRO_TELEMETRY_DISABLED=1
WORKDIR /app
RUN apk add --no-cache git && git config --system --add safe.directory '*'
RUN chown node:node /app
USER node
COPY --chown=node:node package*.json ./
RUN npm ci
COPY --chown=node:node . .
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM development AS build
RUN npm run build

FROM scratch AS export
COPY --from=build /app/dist /
