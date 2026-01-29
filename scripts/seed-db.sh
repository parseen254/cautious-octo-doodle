#!/usr/bin/env bash
set -e

echo "🌱 Seeding database with test data..."

# Check if Convex is running
if ! curl -sf http://127.0.0.1:3210/version > /dev/null 2>&1; then
  echo "❌ Convex backend is not running. Run 'pnpm docker:up' first."
  exit 1
fi

# Run seed function via Convex CLI
cd apps/web

echo "📝 Running seed mutations..."

# Create test users
npx convex run testing/seed:seedAllTestData

echo ""
echo "✅ Database seeded successfully!"
echo ""
echo "Test accounts created:"
echo "  - alice@test.com"
echo "  - bob@test.com"
echo "  - charlie@test.com"
echo ""
