# Quick Tabletop

## Overview

This project is a virtual tabletop (VTT) that allows users to play role-playing and strategy games online.

## Project Organization

The project is organized as a monorepo.

## Running the Dev Server

1. Install [node](https://nodejs.org)
2. Run `npm i`
2. Run `npm run dev`

## Database

Local Postgres runs in podman with [Kysely](https://kysely.dev) as the query builder (no ORM).

1. Install [podman](https://podman.io) with the compose provider (`podman compose --help` should work)
2. `cp .env.example .env`
3. Run `npm run db:up`
4. Run `npm run db:migrate`

Schema lives in `packages/db/src/schema.ts` and must be kept in sync with the migrations in `packages/db/migrations/`.