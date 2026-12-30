# All Playwright browsers for tests/compose.yml. The version must match @playwright/test.
FROM mcr.microsoft.com/playwright:v1.66.1-noble
WORKDIR /work
RUN npm init -y >/dev/null && npm pkg set type=module \
  && npm install --no-audit --no-fund @playwright/test@1.66.1 @axe-core/playwright@4
RUN npx playwright install msedge
COPY playwright.config.ts ./
COPY src ./src
# The texts of the interface, at the same relative path as in the repository.
COPY --from=shared i18n.ts /packages/shared/src/i18n.ts
ENTRYPOINT ["npx", "playwright", "test", "--reporter=line", "--output=/tmp/test-results"]
