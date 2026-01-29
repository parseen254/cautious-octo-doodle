#!/usr/bin/env bash
set -e

echo "🔧 Initializing Convex Self-Hosted..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
  echo "❌ Docker is not running. Please start Docker first."
  exit 1
fi

# Start Docker services if not already running
if ! docker compose ps --status running | grep -q "convex-backend"; then
  echo "🐳 Starting Docker services..."
  docker compose up -d
fi

# Wait for backend to be healthy
echo "⏳ Waiting for Convex backend to be ready..."
MAX_RETRIES=30
RETRY_COUNT=0

until curl -sf http://127.0.0.1:3210/version > /dev/null 2>&1; do
  RETRY_COUNT=$((RETRY_COUNT + 1))
  if [ $RETRY_COUNT -ge $MAX_RETRIES ]; then
    echo "❌ Timeout waiting for Convex backend. Check Docker logs:"
    echo "   pnpm docker:logs"
    exit 1
  fi
  echo "   Waiting... ($RETRY_COUNT/$MAX_RETRIES)"
  sleep 2
done

echo "✅ Convex backend is ready!"

# Generate admin key
echo "🔑 Generating admin key..."
ADMIN_KEY=$(docker compose exec -T backend ./generate_admin_key.sh 2>/dev/null | tail -1)

if [ -z "$ADMIN_KEY" ]; then
  echo "⚠️  Could not generate admin key automatically."
  echo "   Run manually: docker compose exec backend ./generate_admin_key.sh"
else
  # Update .env.local with admin key
  if [ -f .env.local ]; then
    # Use sed to replace the admin key line (cross-platform)
    if [[ "$OSTYPE" == "darwin"* ]]; then
      sed -i '' "s|CONVEX_SELF_HOSTED_ADMIN_KEY=.*|CONVEX_SELF_HOSTED_ADMIN_KEY=$ADMIN_KEY|" .env.local
    else
      sed -i "s|CONVEX_SELF_HOSTED_ADMIN_KEY=.*|CONVEX_SELF_HOSTED_ADMIN_KEY=$ADMIN_KEY|" .env.local
    fi
    echo "✅ Admin key saved to .env.local"
  else
    echo "⚠️  .env.local not found. Run 'pnpm setup' first."
    echo "   Admin key: $ADMIN_KEY"
  fi
fi

echo ""
echo "✅ Convex initialization complete!"
echo ""
echo "Dashboard available at: http://localhost:6791"
echo "Backend API at: http://localhost:3210"
echo "Site proxy at: http://localhost:3211"
echo ""
echo "Next: Run 'pnpm dev' to start development"
echo ""
