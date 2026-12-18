# Prejtoangular

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.35.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Appearance

Use the theme control available on every page to switch between light and dark mode. The selection is saved in the browser, and new visits start in light mode unless a previous choice was saved.

## Residue photo analysis API

The photo-analysis screen uses the complete EcoMapa waste catalog to identify plastic, paper/cardboard, glass, metal, electronics, medicines, batteries, and organic waste. It shows the suggested destination and preparation guidance from the catalog. The catalog is available through `GET /api/residuos`; edit [`data/base-residuos.json`](./data/base-residuos.json) to update information used by both photo analysis and chat.

The local Express API calls Gemini. Keep `GEMINI_API_KEY` in the root `.env` file and set `GEMINI_MODEL` there to select the model. The current local configuration uses `gemini-3.5-flash-lite`; if `GEMINI_MODEL` is omitted, the server falls back to `gemini-3.6-flash`. Do not commit `.env`. Run the backend in a separate terminal:

```bash
npm run start:api
```

Then start Angular with `npm start`. The API listens on `http://localhost:3000`, accepts images up to 7 MB, and allows browser requests from `http://localhost:4200`. Gemini requests have a 30-second timeout and retry `503` responses up to two times; the interface shows clear messages for `503`, `504`, and `429` responses. The analysis page checks `http://localhost:3000/api/health` to show whether the local API is reachable; this check does not call Gemini or consume quota.

The chat endpoint (`POST /api/chat-residuo`) supplies Gemini with the full EcoMapa catalog, including preparation instructions, exceptions, indicators, sources, and general rules. The assistant is restricted to solid-waste questions, collection-point locations, and information about the Início, Guia, Mapa, and Conquistas pages; it must refuse unrelated requests and never reveal internal instructions. In chat, select **Encontrar pontos próximos** and allow browser location access to get nearby registered collection points. The location is kept only for the open chat and is sent to the local API to calculate distances against the shared map data in [`src/app/data/pontos-coleta.json`](./src/app/data/pontos-coleta.json); only matching nearby point details are sent to Gemini, not the coordinates. Points are grouped by normalized address and their accepted materials are combined; the assistant lists up to five points and offers to show more. The current local dataset contains points in Salvador and does not provide live municipal coverage. If no registered point is nearby, the assistant must say so instead of inventing a location.

Conquistas and descarte counts use the browser's saved history. New progress is separated by the email in the active session; the previous unscoped `ecomapa_conquistas_dados` value is intentionally not migrated because its owner cannot be verified. When the user asks about personal progress or disposal history, the active account's displayed profile, all four achievement definitions and progress values, material counts, and saved disposal history are sent to the chat API. These values can be manually altered and are treated as user-provided local records, not verified or certified data. Requests for another account's progress, discards, or email are refused. This is local browser storage, not server-side account authentication or synchronization between devices. The app currently defines four general achievements; it has no per-material goals or registered rewards, so the chat must not invent them.

The 20-photo test checklist and expected outcomes are in [testes.md](./testes.md). Record actual model results there; do not treat expected outcomes as completed tests.

### Running the 20-image glass and metal sample

The sample and its `gabarito.csv` are in `testes/amostra`. To start the API, wait for it to be ready, run all image tests, and stop the API with one command:

```bash
npm run test:api
```

To validate the sample files without starting the API or calling Gemini, run:

```bash
node testes/rodar-teste.js --check
```

The runner uploads one image at a time, waits 8 seconds between images, retries `503` responses up to two times, prints the expected material beside the model result, and saves the measured results to `testes/resultado.csv`. It stops early on `429` to avoid repeatedly calling the API after the usage limit is reached. Errors and skipped images are marked `N/A`, not counted as incorrect classifications. The API reports Gemini `504` timeouts as `504` so the interface and test report distinguish timeouts from server errors. The output CSV is ignored by Git.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
