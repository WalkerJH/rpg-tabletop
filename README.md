# Quick RPG Tabletop

## Overview

This project is a virtual tabletop (VTT) that allows users to play role-playing and strategy games online.

## Project Organization

The project is organized as a monorepo. It includes two apps: frontend and backend. The frontend renders user interface elements using React and renders gameplay scenes using Pixi. The backend manages data and connects players to one another using Node and Hono.

## Running the Dev Server

1. Install [node](https://nodejs.org)
2. Run `npm i`
2. Run `npm run dev`

## Database

The local Postgres database runs in podman.

1. Install [podman](https://podman.io) with the compose provider (`podman compose --help` should work)
2. `cp .env.example .env` and set the database password in `.env`.
3. Run `npm run db:up`
4. Run `npm run db:migrate`  
