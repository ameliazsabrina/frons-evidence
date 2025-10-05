-- Function to handle user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
    );

    -- Create initial credits for new user
    INSERT INTO public.credits (user_id, credits_remaining, credits_used, total_credits)
    VALUES (NEW.id, 1000, 0, 1000);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user registration
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to deduct credits safely
CREATE OR REPLACE FUNCTION public.deduct_credits(
    p_user_id UUID,
    p_amount INTEGER,
    p_description TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    current_credits INTEGER;
BEGIN
    -- Get current credits with row lock
    SELECT credits_remaining INTO current_credits
    FROM public.credits
    WHERE user_id = p_user_id
    FOR UPDATE;

    -- Check if user has enough credits
    IF current_credits IS NULL OR current_credits < p_amount THEN
        RETURN FALSE;
    END IF;

    -- Deduct credits
    UPDATE public.credits
    SET
        credits_remaining = credits_remaining - p_amount,
        credits_used = credits_used + p_amount,
        updated_at = NOW()
    WHERE user_id = p_user_id;

    -- Log the transaction
    INSERT INTO public.credit_transactions (user_id, type, amount, description)
    VALUES (p_user_id, 'deduction', -p_amount, p_description);

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to add credits
CREATE OR REPLACE FUNCTION public.add_credits(
    p_user_id UUID,
    p_amount INTEGER,
    p_description TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Add credits
    UPDATE public.credits
    SET
        credits_remaining = credits_remaining + p_amount,
        total_credits = total_credits + p_amount,
        updated_at = NOW()
    WHERE user_id = p_user_id;

    -- Log the transaction
    INSERT INTO public.credit_transactions (user_id, type, amount, description)
    VALUES (p_user_id, 'purchase', p_amount, p_description);

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get conversation with message count
CREATE OR REPLACE FUNCTION public.get_conversations_with_message_count(p_user_id UUID)
RETURNS TABLE (
    id UUID,
    title TEXT,
    message_count BIGINT,
    last_message_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        c.id,
        c.title,
        COALESCE(msg_count.count, 0) as message_count,
        COALESCE(msg_count.last_message_at, c.created_at) as last_message_at,
        c.created_at,
        c.updated_at
    FROM public.conversations c
    LEFT JOIN (
        SELECT
            conversation_id,
            COUNT(*) as count,
            MAX(created_at) as last_message_at
        FROM public.messages
        GROUP BY conversation_id
    ) msg_count ON c.id = msg_count.conversation_id
    WHERE c.user_id = p_user_id
    ORDER BY COALESCE(msg_count.last_message_at, c.created_at) DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update conversation title based on first message
CREATE OR REPLACE FUNCTION public.update_conversation_title()
RETURNS TRIGGER AS $$
DECLARE
    conv_title TEXT;
    first_user_message TEXT;
BEGIN
    -- Only process user messages
    IF NEW.role = 'user' THEN
        -- Get the current conversation title
        SELECT title INTO conv_title
        FROM public.conversations
        WHERE id = NEW.conversation_id;

        -- If title is still default/generic, update it
        IF conv_title IS NULL OR conv_title = 'New Conversation' OR conv_title = '' THEN
            -- Truncate message content to create a title
            first_user_message := LEFT(NEW.content, 50);
            IF LENGTH(NEW.content) > 50 THEN
                first_user_message := first_user_message || '...';
            END IF;

            UPDATE public.conversations
            SET title = first_user_message, updated_at = NOW()
            WHERE id = NEW.conversation_id;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-update conversation titles
CREATE TRIGGER auto_update_conversation_title
    AFTER INSERT ON public.messages
    FOR EACH ROW EXECUTE FUNCTION public.update_conversation_title();