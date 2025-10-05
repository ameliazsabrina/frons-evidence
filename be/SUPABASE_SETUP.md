# Supabase Setup Guide

This guide will help you set up Supabase integration for the FronsAI backend.

## Prerequisites

- Supabase account (free tier is sufficient for development)
- Your Supabase project credentials
- Bun runtime environment

## Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create an account
2. Create a new project
3. Wait for the project to be provisioned (usually takes 1-2 minutes)

## Step 2: Get Your Credentials

From your Supabase dashboard, go to **Settings > API** and copy:

- `Project URL` → `SUPABASE_URL`
- `anon public` key → `SUPABASE_ANON_KEY`
- `service_role secret` key → `SUPABASE_SERVICE_ROLE_KEY`

## Step 3: Configure Environment Variables

Create/update your `.env` file in the backend directory:

```env
# OpenAI API Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Server Configuration
PORT=8080

# Supabase Configuration
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

## Step 4: Run Database Migrations

### Option A: Using Supabase SQL Editor (Recommended)

1. Go to your Supabase dashboard
2. Navigate to **SQL Editor**
3. Create a new query
4. Copy and paste the contents of `supabase/migrations/001_initial_schema.sql`
5. Run the query
6. Repeat for `supabase/migrations/002_create_functions.sql`

### Option B: Using Supabase CLI (Advanced)

If you have the Supabase CLI installed:

```bash
cd be
supabase db reset
supabase db push
```

## Step 5: Enable Authentication (Optional but Recommended)

1. Go to **Authentication > Settings** in your Supabase dashboard
2. Configure your preferred auth providers (Email, Google, GitHub, etc.)
3. Set up your site URL for redirects

For development, you can use:
- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/**`

## Step 6: Install Dependencies and Start

```bash
cd be
bun install
bun run dev
```

## Step 7: Verify Setup

1. Start your backend server
2. Visit `http://localhost:8080/docs` to see the API documentation
3. Check the console logs for successful database initialization:
   ```
   ✅ Database initialized successfully
   ✅ AI services initialized successfully
   ```

## Database Schema Overview

The migration creates the following tables:

### Core Tables
- `users` - User profiles (extends Supabase auth.users)
- `credits` - User credit balances and usage
- `conversations` - Chat conversation metadata
- `messages` - Individual chat messages
- `usage_logs` - API usage analytics
- `credit_transactions` - Credit purchase/deduction history

### Key Features
- **Row Level Security (RLS)** - Users can only access their own data
- **Automatic credit allocation** - New users get 1000 credits
- **Auto-updating conversation titles** - Based on first message
- **Usage tracking** - Comprehensive analytics and billing

## Testing the Integration

### Test Credit System
```bash
curl -X GET "http://localhost:8080/credits"
```

### Test Chat with Persistence
```bash
curl -X POST "http://localhost:8080/chat" \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello, how are you?"}'
```

### Test Conversation Retrieval
```bash
curl -X GET "http://localhost:8080/chat/conversations"
```

## Authentication Testing

To test with authentication, you'll need a valid JWT token from Supabase Auth:

```bash
curl -X GET "http://localhost:8080/credits/usage" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Troubleshooting

### Common Issues

1. **Database connection failed**
   - Check your `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
   - Ensure your Supabase project is active

2. **Migration errors**
   - Verify you ran both migration files in order
   - Check for any syntax errors in the SQL

3. **RLS policy errors**
   - Ensure you're using the service role key for admin operations
   - Check that RLS policies are properly configured

4. **Authentication issues**
   - Verify your JWT token is valid and not expired
   - Check that the auth middleware is properly configured

### Debug Mode

Set the following environment variable for detailed logging:

```env
LOG_LEVEL=debug
```

## Production Considerations

1. **Security**
   - Never expose your `SUPABASE_SERVICE_ROLE_KEY` in client-side code
   - Use environment variables for all sensitive credentials
   - Enable RLS on all tables

2. **Performance**
   - Consider adding database indexes for frequently queried columns
   - Implement connection pooling for high-traffic applications
   - Monitor query performance in Supabase dashboard

3. **Backup**
   - Enable automated backups in Supabase dashboard
   - Consider point-in-time recovery for production data

## Next Steps

- Set up Supabase Auth in your frontend
- Implement real-time features using Supabase subscriptions
- Add more sophisticated user roles and permissions
- Integrate with payment providers for credit purchases