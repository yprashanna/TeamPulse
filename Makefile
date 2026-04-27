.PHONY: install dev test lint lint-fix format docker-up docker-down docker-build db-setup clean help

# default target
help:
	@echo "TeamPulse — Available commands:"
	@echo ""
	@echo "  make install      Install dependencies"
	@echo "  make dev          Start development server with hot reload"
	@echo "  make test         Run test suite"
	@echo "  make lint         Run ESLint"
	@echo "  make lint-fix     Run ESLint and auto-fix issues"
	@echo "  make format       Format code with Prettier"
	@echo "  make db-setup     Initialize the SQLite database"
	@echo "  make docker-up    Start with Docker Compose"
	@echo "  make docker-down  Stop Docker Compose"
	@echo "  make docker-build Rebuild Docker image"
	@echo "  make clean        Remove node_modules and data"
	@echo ""

install:
	npm install

dev:
	@if [ ! -f .env ]; then \
		echo "⚠️  No .env file found. Copying .env.example..."; \
		cp .env.example .env; \
		echo "📝 Edit .env with your Slack and Groq credentials before running"; \
		exit 1; \
	fi
	npm run dev

test:
	npm test

test-coverage:
	npm run test:coverage

lint:
	npm run lint

lint-fix:
	npm run lint:fix

format:
	npm run format

db-setup:
	@mkdir -p data
	node src/db/setup.js

docker-up:
	@if [ ! -f .env ]; then cp .env.example .env; echo "Created .env from .env.example — fill in your credentials!"; fi
	docker-compose up -d
	@echo "✅ TeamPulse running at http://localhost:3000"

docker-down:
	docker-compose down

docker-build:
	docker-compose build --no-cache

clean:
	rm -rf node_modules data coverage
	@echo "Cleaned up"
