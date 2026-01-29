#!/usr/bin/env bash
set -e

echo "🚀 Setting up TanStack Start + Convex Self-Hosted..."

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "❌ Docker is required but not installed."; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "❌ pnpm is required but not installed."; exit 1; }
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed."; exit 1; }

echo "✅ Prerequisites check passed"

# Create .env.local from example if it doesn't exist
if [ ! -f .env.local ]; then
  echo "📝 Creating .env.local from .env.example..."
  cp .env.example .env.local
  echo "⚠️  Please update .env.local with your configuration"
fi

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
  echo "❌ Docker is not running. Please start Docker and try again."
  exit 1
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Run 'pnpm docker:up' to start the Convex backend"
echo "  2. Run 'pnpm convex:init' to initialize Convex (generates admin key)"
echo "  3. Run 'pnpm dev' to start development"
echo ""
echo "Useful commands:"
echo "  pnpm docker:logs  - View Docker container logs"
echo "  pnpm docker:reset - Reset Docker volumes and restart"
echo "  pnpm test         - Run tests"
echo ""
