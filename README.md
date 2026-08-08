# SkillSync

An intelligent platform for discovering, evaluating, developing, demonstrating, and connecting people's skills with learning opportunities, projects, teams, organizations, and career opportunities.

## Current Architecture

SkillSync is built as a scalable monorepo using modern production-ready technologies:

### Technology Stack

**Frontend (apps/web)**
- Next.js 14+ (App Router)
- React 18+
- TypeScript 5+
- Tailwind CSS
- shadcn/ui component library

**Backend (apps/api)**
- Node.js 20+
- TypeScript 5+
- Fastify or Hono (lightweight, fast HTTP framework)
- Prisma ORM
- PostgreSQL

**Shared Packages (packages/)**
- `@skillsync/ui` - Shared React components
- `@skillsync/config` - Shared configuration (ESLint, Prettier, Tailwind, TypeScript)
- `@skillsync/types` - Shared TypeScript types and interfaces
- `@skillsync/utils` - Shared utility functions

**Infrastructure**
- Docker / Docker Compose for local development
- GitHub Actions for CI/CD
- Designed for cloud deployment (AWS, GCP, Vercel, Railway, etc.)

## Directory Structure

```
skillsync/
├── apps/
│   ├── web/                 # Next.js frontend application
│   └── api/                 # Backend API service
├── packages/
│   ├── ui/                  # Shared React component library
│   ├── config/              # Shared tooling configurations
│   ├── types/               # Shared TypeScript type definitions
│   └── utils/               # Shared utility functions
├── services/                # Microservices (future phases)
├── database/                # Database migrations, seeds, schemas
├── infrastructure/          # Infrastructure as Code (Terraform, etc.)
├── docs/                    # Documentation
├── scripts/                 # Build, deployment, utility scripts
├── tests/                   # End-to-end and integration tests
├── .github/
│   └── workflows/           # GitHub Actions CI/CD pipelines
├── .env.example             # Environment variable template
├── .gitignore               # Git ignore rules
├── package.json             # Root package.json with workspaces
├── turbo.json               # Turborepo configuration
├── tsconfig.json            # Root TypeScript configuration
└── README.md                # This file
```

## Planned Major Subsystems

| Phase | Subsystem | Description |
|-------|-----------|-------------|
| 0 | Foundation | Monorepo setup, CI/CD, basic tooling |
| 1 | Core Platform | Auth, user profiles, skills taxonomy, basic API |
| 2 | Intelligence | AI-powered skill assessment, recommendations, matching |
| 3 | Collaboration | Projects, teams, mentorship, learning paths |
| 4 | Marketplace | Job board, freelance gigs, skill verification |
| 5 | Enterprise | Organization dashboards, analytics, SSO, compliance |

### Phase 0 (Current) - Foundation Only
- Monorepo structure with Turborepo
- Shared TypeScript configuration
- Shared ESLint/Prettier configuration
- Docker Compose for local development
- GitHub Actions CI pipeline
- Basic project documentation

### Phase 1+ (Future)
- Authentication (NextAuth.js / custom JWT)
- PostgreSQL schema with Prisma
- Skills taxonomy and ontology
- User profiles and skill portfolios
- REST/gRPC API with OpenAPI docs
- Unit/integration/e2e test structure

## Local Development Strategy

### Prerequisites
- Node.js 20+
- npm 10+ (or pnpm/yarn)
- Docker & Docker Compose
- PostgreSQL (via Docker)
- Git

### Getting Started

```bash
# Clone the repository
git clone <repository-url>
cd skillsync

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Start infrastructure (PostgreSQL, Redis, etc.)
docker-compose up -d

# Run database migrations (when available)
npm run db:push

# Start development servers
npm run dev
```

### Available Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start all development servers |
| `npm run build` | Build all packages and apps |
| `npm run lint` | Lint all packages |
| `npm run test` | Run all tests |
| `npm run format` | Format code with Prettier |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to database |
| `npm run db:studio` | Open Prisma Studio |

### Development Workflow

1. Create feature branch from `main`
2. Make changes with tests
3. Run `npm run lint` and `npm run test`
4. Submit PR with description
5. CI must pass (lint, typecheck, test, build)
6. Code review required
7. Squash merge to `main`

## Configuration

### Environment Variables

See `.env.example` for all required environment variables. Copy to `.env` and fill in values.

### Tooling Versions

- Node.js: 20.x (LTS)
- TypeScript: 5.3+
- Turborepo: 2.0+
- Next.js: 14.x
- Prisma: 5.x
- Tailwind CSS: 3.4+

## Contributing

1. Follow the existing code style
2. Write tests for new functionality
3. Update documentation as needed
4. Keep PRs focused and atomic
5. Use conventional commits

## License

Proprietary - All rights reserved.