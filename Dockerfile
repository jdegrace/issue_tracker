# ---- deps ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- build ----
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Prisma client needs DATABASE_URL at generate time for some setups;
# for standard postgres provider it's fine without, but harmless to pass.
ARG DATABASE_URL="postgresql://postgres:postgres@db:5432/issuedb?schema=public"
ENV DATABASE_URL=${DATABASE_URL}

# Generate Prisma client + build Next app
RUN npx prisma generate
RUN npm run build

# ---- runner ----
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy only what we need
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public

# Prisma schema & migrations (needed to run migrate on startup)
COPY --from=builder /app/prisma ./prisma

EXPOSE 3000

# Run migrations then start the server
CMD sh -c "npx prisma migrate deploy && node node_modules/next/dist/bin/next start -p 3000"

