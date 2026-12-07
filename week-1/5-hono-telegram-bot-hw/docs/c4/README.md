# C4 model diagrams

PlantUML sources for the Hono Telegram Bot. The diagrams are derived from the
current code (`src/index.js`, `src/presentation/`, `src/application/`,
`src/adapter/`) and from the local-development workflow described in `README.md`.

## Diagrams

| File | C4 level | Scope |
| --- | --- | --- |
| `context.puml` | 1 - System Context | The bot, Telegram users, the Telegram platform, WeatherAPI.com, Frankfurter and the operator |
| `container.puml` | 2 - Container | The single Node.js/Hono service and its external systems |
| `component.puml` | 3 - Component | Routes, webhook handler, use cases, adapters, composition root |
| `deployment.puml` | Deployment | Local Node.js process, SSH reverse tunnel, Telegram Cloud |

## Rendering

### VS Code / Cursor

The `jebbs.plantuml` extension is installed in VS Code and Cursor. Open a
`.puml` file and press `Option+D` on macOS (`Alt+D` on Windows/Linux) to open
the preview. Use the command palette to export the diagram to SVG or PNG.

The extension needs a local Java runtime and PlantUML. They are installed with
Homebrew as the `plantuml` formula (which also installs `openjdk` and
`graphviz`). Homebrew keeps OpenJDK keg-only, so both editors are configured
with `"plantuml.java": "/opt/homebrew/opt/openjdk/bin/java"`.

Rendered snapshots are in `out/` (both SVG and PNG). They are regenerated with
the commands below.

### Command line

Run from this directory so the relative includes resolve consistently:

```bash
cd docs/c4
plantuml -tsvg context.puml container.puml component.puml deployment.puml
plantuml -tpng context.puml container.puml component.puml deployment.puml
```

## Local C4-PlantUML copy

`vendor/c4-plantuml/` contains the required files from
[plantuml-stdlib/C4-PlantUML](https://github.com/plantuml-stdlib/C4-PlantUML)
(commit `f998c468`, 2026-08-26) and its MIT license. The upstream include
guards were replaced with explicit includes so the diagrams render without
network access, and the deprecated unprefixed layout variables were migrated to
`$`-prefixed globals to avoid PlantUML 1.2026+ deprecation warnings. Each
diagram includes the files in dependency order:

```text
C4.puml -> C4_Context.puml -> C4_Container.puml -> C4_Component.puml / C4_Deployment.puml
```

When updating the vendored files, keep this include order or restore the
upstream files and use PlantUML's standard library includes (`<C4/...>`).

## Modeling notes

- The service is one deployable container: HTTP routing, webhook validation,
  the use cases and all adapters run in the same Node.js process.
- `secrets.mjs` is runtime configuration, not a C4 container or component. It is
  loaded at startup and mentioned in element descriptions;
  `secrets.example.mjs` documents the expected variables.
- Hono and `@hono/node-server` are implementation libraries, not C4 components.
  They appear as technology choices rather than separate elements.
- The context diagram intentionally omits protocols and deployment details. The
  container, component and deployment diagrams add them where they are useful.
- The `/start` use case sends the greeting and command list immediately.
- `/weather` and `/convert` call WeatherAPI.com and Frankfurter through
  dedicated adapters and show those services as external systems.
- `/time` uses the same WeatherAPI.com adapter to fetch local time and timezone.
- `/compliment` picks a random compliment from a local list and has no external
  dependency.
- Text messages that are not commands are acknowledged without a reply.
- The deployment diagram describes local development. Telegram requires a
  public HTTPS URL, so the process is exposed through an SSH reverse tunnel
  such as `localhost.run`. WeatherAPI.com and Frankfurter are external SaaS
  dependencies and are shown in the context, container and component views.
  There is no cloud runtime, container platform or CI/CD pipeline in the
  current project.

## C4 conformance

The diagrams follow the guidance at [c4model.com/diagrams](https://c4model.com/diagrams):

- **System context:** shows the software system in scope, its users and directly
  connected software systems, without protocols or low-level technology detail.
- **Container:** shows applications/data stores, their technology, and
  inter-process protocols. The system has exactly one deployable container.
- **Component:** zooms into that container and shows only C4 components, not
  third-party libraries or configuration files.
- **Deployment:** maps the container instance onto deployment nodes in one
  environment (local development) and shows the tunnel/Telegram infrastructure
  as supporting nodes and an external system.
- Every diagram has a title, an explicit scope, a legend, named and described
  elements, and labelled unidirectional relationships.
