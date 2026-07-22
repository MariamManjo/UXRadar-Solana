# Match package-lock Playwright version so Chromium + system libs stay compatible.
FROM mcr.microsoft.com/playwright:v1.61.1-jammy

WORKDIR /app

COPY . .

RUN npm install
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]
