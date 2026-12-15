# Prejtoangular

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.35.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Residue photo analysis API

The photo-analysis screen identifies recyclable glass and metal packaging. Glass packaging goes to the green bin and recyclable metal packaging to the yellow bin; mirrors, tempered glass, windows, and lamps must not be classified as ordinary recyclable glass. The screen previews the selected photo, highlights the recommended bin, and warns when confidence is low.

The local Express API calls Gemini. Keep `GEMINI_API_KEY` in the root `.env` file and set `GEMINI_MODEL` there to select the model. The current local configuration uses `gemini-3.5-flash-lite`; if `GEMINI_MODEL` is omitted, the server falls back to `gemini-3.6-flash`. Do not commit `.env`. Run the backend in a separate terminal:

```bash
npm run start:api
```

Then start Angular with `npm start`. The API listens on `http://localhost:3000`, accepts images up to 7 MB, and allows browser requests from `http://localhost:4200`. Gemini requests have a 30-second timeout and retry `503` responses up to two times; the interface shows clear messages for `503`, `504`, and `429` responses. The analysis page checks `http://localhost:3000/api/health` to show whether the local API is reachable; this check does not call Gemini or consume quota.

The chat endpoint (`POST /api/chat-residuo`) supplies Gemini with the EcoMapa waste guidance in [`data/base-residuos.json`](./data/base-residuos.json). This catalog covers plastic, paper/cardboard, glass, metal, electronics, medicines, batteries, and organic waste, including disposal preparation and available indicator sources. Update that JSON file to change the chat's project-specific knowledge. It is a local project dataset, not a live municipal database: the assistant must not invent collection locations, schedules, or city-specific rules.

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
