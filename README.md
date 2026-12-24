# Rauversion: Music Multiverses

Rauversion is an open-source music platform that empowers artists to share, distribute, and monetize their music directly with fans. Our mission is to provide a transparent and artist-friendly alternative to mainstream streaming services.

Rauversion is built on Ruby on Rails.

---

[![CI](https://github.com/rauversion/rauversion-ror/actions/workflows/ruby.yml/badge.svg)](https://github.com/rauversion/rauversion-ror/actions/workflows/ruby.yml)

<!--[![Maintainability](https://api.codeclimate.com/v1/badges/29736b742904813c7fec/maintainability)](https://codeclimate.com/github/rauversion/rauversion-ror/maintainability)
-->

![Image](https://github.com/user-attachments/assets/7ec88799-364f-4200-8fc2-160a7a47bfa8)

![Image](https://github.com/user-attachments/assets/9610bc9e-c5ba-47dc-a8a1-4dd9eb781d10)

![Image](https://github.com/user-attachments/assets/c6e13ff3-5ef6-41d1-bbd8-66533f68815e)

![Image](https://github.com/user-attachments/assets/36512ed5-1520-4723-b02b-3c92ad7ab433)

![Image](https://github.com/user-attachments/assets/028a6093-7f1a-4bf9-8fff-bbcebb4a1e18)


## Features:
 + Account system with different providers, Twitter, Discord, Twitch.
 + Roles to open or closed communities.
  
### Music publishing:
  + Audio processing to format mp3 and audio analysis to draw audio peaks.
  + Audio player, embeddable, with chunk range loading processing to save bandwidth.
  + Music publishing preferences, downloadable, private, attribution settings, like creative commons, all rights reserved.
  + Uploads for tracks, albums, and playlists with their meta information.
  + Multi-upload provider local or AWS, other providers could be implemented.
  + Sellable tracks & albums with Stripe, for connected accounts or main account.
  + Tagging tracks, playlists & albums.
### Music Listening:
  + Follow artists
  + Make playlists & reposts
  + Comments on tracks and albums.

### Events: 
  + Event scheduling
  + Host & managers
  + Ticketing service with QR validation
  + Sell event tickets via Stripe or transbank (Chile).
  + Use Stripe Connect to ease the payouts.
  + Streaming services via Twitch, Zoom, Whereby, Mux, and Stream Yard.
  + Attendees event details.
  + Public page with ticket checkout for paid or free tickets.

### Publishing magazine:
  + Articles management publishing: Draft, Public, Listed and partially public.
  + Showcase articles on the homepage.
  + Text editor based on [Dante3](https://dante-editor.dev)
  + Cover image.
  + Article Categories.
  
### Marketplace:
  + Sell Music: Physical formats, CD, Vinyls, Casettes.
  + Sell Gear: Used gear for trade or Barter.
  + Offer services: Different services for professionals.
  + Merch: General merch offerings.
  
### LinkTree like Supported
  + add multiple links from different sources.

### Service Bookings:
  + Book the services with clients
  + Use Messaging board to coordinate stuff

## setup

Rauversion is written in Ruby on top of the Rails Framework:

> Ruby 3.3.14

You can develop directly in a container with [vscode devcontainer](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) or [neovim devcontainer](https://github.com/jamestthompson3/nvim-remote-containers)

To start your Rauversion server:

  * Install dependencies with `bundle install`
  * rename `.env.example` to `.env` and add your variable configurations
  * Create and migrate your database with `rails db:setup`
  * Compile assets `yarn install.`
  * Start Rails server with `./bin/dev`

Now you can visit [`localhost:3000`](http://localhost:3000) from your browser.

### Newsletter copilot

Set `OPENAI_API_KEY` in the Rails server environment to enable the copilot in **Newsletter → Templates → Edit**. It uses the OpenAI Responses API. Set `OPENAI_NEWSLETTER_MODEL` to override the default (`gpt-4.1-mini`) with a model that supports Structured Outputs.

In **Conversar**, the copilot uses the current draft and recent turns to propose targeted edits or insert new blocks. You can refine the proposal before applying it. Use **Crear desde cero** when you want to replace the contents of the draft. For a payment reminder, select an event in the editor or start from a broadcast whose audience uses only that event's pending-payment source. The copilot sends the text and context needed for the task to OpenAI; it does not send audience data or deliver emails.

Use `{{ticket_title|your ticket}}` to set fallback text when a variable has no known value. The same fallback syntax works in preview, test emails, and broadcasts.


### File preprocessing requirements:

+ Lame
+ FFMPEG
+ audiowaveform
+ vips


## Local development

First you will need to copy the `.env.example` and rename it to .env you can set & tweak as many vars you want. when you are ready you will need to setup database:

First install dependences:

```bash
bundle install
yarn install
```

Prepare Database:

```bash
bundle exec rails db:prepare
```

### IP blocks

Platform admins manage individual addresses at `/admin/ip_blocks`. Blocks apply across all sites. The primary database stores the IP, reason, moderator and timestamps. Rack::Attack reads a shared list of addresses from Solid Cache and keeps a short copy per worker. Changes propagate within five seconds. Clearing the cache leaves the records intact.

Development uses `POSTGRES_DATABASE_CACHE` and tests use a dedicated test cache database. For production, set `DATABASE_CACHE_URL` to a separate PostgreSQL database shared by all web workers and run `bin/rails db:prepare` before starting them. The IP list has its own Solid Cache store, so other uses of `Rails.cache` keep their existing configuration.

### Start the server

There are some ways to start the server, the most straigforward is

`./bin/dev` 

That will start all the process using what is declared in `Procfile.dev` including the server, the background workers and the assets precompilation with watchers. This is good for frontend development as change in the assets will trigger a rebuild.

#### Start only the server:

`rails s`

This will only run server only. No assets precompilation.


## Docker for development

### requirements

The development image expects that youhave a local postgres installation running on localhost with the defaults. you can set some envs to set non default pg:

```bash
POSTGRES_USERNAME
POSTGRES_PASSWORD
POSTGRES_HOST
```


### Start app
- docker-compose up
- docker compose up --build  # will rebuild  
- docker-compose build --no-cache # refreshed build  

### Run Rails app only

docker compose run --rm rails bin/rails s

### Bash console
- docker compose run --rm rails bash

## Remove containers
docker compose down -v  # remove containers and volumes


## Credits

### Flag rendering API:

+ https://flagpedia.net/download/api


