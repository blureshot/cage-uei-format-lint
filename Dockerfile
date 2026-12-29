FROM node:20-alpine
LABEL org.opencontainers.image.source="https://github.com/blureshot/cage-uei-format-lint" \
      org.opencontainers.image.description="Format checker for CAGE, SAM.gov UEI, DUNS and NAICS codes with a CSV batch linter. Offline CLI." \
      org.opencontainers.image.licenses="MIT"
WORKDIR /app
COPY package.json LICENSE ./
COPY src ./src
COPY bin ./bin
USER node
ENTRYPOINT ["node", "/app/bin/cage-lint.js"]
CMD ["--help"]
