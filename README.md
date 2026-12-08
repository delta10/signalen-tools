# Signalen Tools

Signalen Tools is a web application developed by Delta10
to simplify the creation, management and testing of routing
expressions and additional questions for Signalen.

The application provides a graphical interface for managing
routing configurations, reducing the need to manually write
and maintain complex expressions. It also provides a simulation
environment in which routing configurations can be tested
before being exported to Signalen.

## Features

### Routing expressions

- View, search, filter and sort existing routing expressions.
- Create, edit and delete routing expressions.
- Configure routing destinations, including departments
  and individual users.
- Manage expression priority and activation status.
- Construct expressions using a visual query builder.
- Combine categories, geographical areas and additional
  questions using AND and OR conditions.
- Enter expression code manually when needed.

### Routing simulation

- Simulate incoming reports using categories, geographical
  areas and answers to additional questions.
- Identify matching routing expressions.
- Visualize the routing process and resulting destination.
- Evaluate routing configurations based on their priority,
  where a lower order number represents a higher priority.

The simulation is intended to support configuration and
testing, rather than replace the actual Signalen routing engine.

### Additional questions

- View, search, create and edit additional questions.
- Configure question labels, answer options and categories.
- Support single-choice and multiple-choice questions.
- Configure whether a question is required.
- Configure conditional follow-up questions using
  Signalen's `ifOneOf` structure.

### Import and export

- Import existing routing expressions and reference data
  from Signalen.
- Import user data from CSV files.
- Export supported configurations for further use in Signalen.
- Work with configurations locally without directly
  modifying a live Signalen environment.

## Getting started

### Prerequisites

- Node.js (a supported LTS version)
- pnpm
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/delta10/signalen-tools.git
cd signalen-tools
```

Install the project dependencies:

```bash
pnpm install
```

Start the development server:

```bash
pnpm dev
```

Open the local URL displayed in the terminal.

### Initial setup

The application relies on imported Signalen data to provide
the necessary routing configuration and reference data.

After starting the application, navigate to the home page
and import the relevant datasets.

| Dataset | Purpose |
| --- | --- |
| `expressions.json` | Expression definitions |
| `routing-expressions.json` | Routing destinations and priorities |
| `categories.json` | Report categories |
| `departments.json` | Available departments |
| `areas.json` | Geographical areas |
| `questions.json` | Additional questions and answers |
| Users CSV | Users and department assignments |

Use datasets originating from the same Signalen environment
to maintain consistency between references.

Once the relevant datasets have been imported, routing
expressions and additional questions can be managed through
the application.

## Available scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Create a production build and run TypeScript checks |
| `pnpm preview` | Preview the production build locally |
| `pnpm lint` | Run Oxlint |
| `pnpm test` | Run Vitest in watch mode |
| `pnpm test:run` | Run all tests once |

## Technology stack

The application is built using React and TypeScript.

| Technology | Purpose |
| --- | --- |
| React | User interface |
| TypeScript | Static typing |
| Vite | Development server and build tooling |
| TanStack Router | Application routing |
| TanStack Query | Data and state management |
| TanStack Form | Form management and validation |
| TanStack Table | Interactive data tables |
| Tailwind CSS | Styling |
| shadcn/ui | Reusable UI components |
| React Query Builder | Visual expression builder |
| React Flow (`@xyflow/react`) | Routing visualization |
| Papa Parse | CSV parsing |
| Vitest | Automated testing |
| Oxlint | Code linting |

## Project structure

```text
src/
├── components/       # Reusable UI and application components
├── data/             # Application data
├── hooks/            # Custom React hooks
├── lib/              # Shared library utilities
├── mappers/          # Data and expression transformations
├── repositories/     # Data persistence and retrieval
├── routes/           # Application pages and routing
├── services/         # External service communication
├── test/             # Automated tests
├── types/            # TypeScript type definitions
├── utils/            # Shared application logic
├── main.tsx          # Application entry point
└── index.css         # Global styles
```

## Architecture

The application follows a client-side, local-first approach.
Imported data is transformed into internal domain models
and stored locally in the browser.

The architecture separates the presentation layer from
data persistence, data transformations and routing logic.

### Domain and transfer models

The application distinguishes between two types of data models:

- **Transfer models:** Represent the original Signalen import
  and export structures.
- **Domain models:** Represent the internal data structures
  used throughout the application.

Mappers are responsible for converting between these models.
This allows the internal application structure to evolve
without unnecessarily changing the external data format.

### Local storage

Application data is persisted using the browser's
LocalStorage API.

Repositories provide an abstraction over the storage
implementation, while custom hooks expose data and
operations to the application components.

This approach allows users to work with configurations
locally without requiring a dedicated application backend
for data persistence.

External services may still be required for expression
validation.

> Clearing browser storage may result in the loss of local
> configurations. Export important changes before clearing
> browser data or switching browsers.

## Testing

Automated tests are implemented using Vitest, with a focus
on application logic and data transformations.

Relevant areas include:

- Import and export mappings.
- Expression generation and parsing.
- Routing expression evaluation.
- Data and configuration validation.

Run the complete test suite using:

```bash
pnpm test
```

Before submitting changes, run the following checks:

```bash
pnpm test
pnpm build
```

Changes affecting routing logic or data transformations
should include corresponding tests.

## Contributing

Create a separate feature or bugfix branch when developing
new functionality.

## Considerations and Future Development

- **Local storage:** The application uses an offline-first approach with LocalStorage. Data is not centrally stored or synchronized.
- **Additional questions:** Currently, only `radio_input` and `checkbox_input` question types are supported.
- **Expression parsing:** When extending the supported expression syntax, consider the dependencies between the Query Builder, parser, mapper, validation, and simulation.
- **Question dependencies:** Changes to question dependencies may affect existing routing expressions.
- **Future development:** Potential extensions include centralized storage, support for additional question types, and broader expression syntax support.

Known issues, feature requests, and further improvements can be tracked through GitHub Issues.

Developed by Delta10.
