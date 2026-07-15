-- =============================================
-- MULTI-TENANT COMPLIANCE SAAS DATABASE SCHEMA
-- =============================================

-- 1. Create Enums for Roles and Task Status/Priority
CREATE TYPE public.org_role AS ENUM ('admin', 'member');
CREATE TYPE public.team_role AS ENUM ('admin', 'member');
CREATE TYPE public.task_status AS ENUM ('backlog', 'in_progress', 'review', 'done');
CREATE TYPE public.task_priority AS ENUM ('low', 'medium', 'high');

-- =============================================
-- 2. BASE TABLES
-- =============================================

-- Organizations (tenants)
CREATE TABLE public.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    logo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- User Profiles (linked to auth.users)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Organization Memberships (links users to organizations with roles)
CREATE TABLE public.organization_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role public.org_role NOT NULL DEFAULT 'member',
    invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(organization_id, user_id)
);

-- Teams within organizations
CREATE TABLE public.teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Team Memberships
CREATE TABLE public.team_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role public.team_role NOT NULL DEFAULT 'member',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(team_id, user_id)
);

-- Tasks
CREATE TABLE public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    status public.task_status NOT NULL DEFAULT 'backlog',
    priority public.task_priority NOT NULL DEFAULT 'medium',
    assignee_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    due_date DATE,
    position INTEGER NOT NULL DEFAULT 0,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Task Tags
CREATE TABLE public.task_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    tag_name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(task_id, tag_name)
);

-- =============================================
-- 3. INDEXES FOR PERFORMANCE
-- =============================================

CREATE INDEX idx_org_memberships_user ON public.organization_memberships(user_id);
CREATE INDEX idx_org_memberships_org ON public.organization_memberships(organization_id);
CREATE INDEX idx_team_memberships_user ON public.team_memberships(user_id);
CREATE INDEX idx_team_memberships_team ON public.team_memberships(team_id);
CREATE INDEX idx_tasks_org ON public.tasks(organization_id);
CREATE INDEX idx_tasks_team ON public.tasks(team_id);
CREATE INDEX idx_tasks_assignee ON public.tasks(assignee_id);
CREATE INDEX idx_tasks_status ON public.tasks(status);
CREATE INDEX idx_task_tags_task ON public.task_tags(task_id);

-- =============================================
-- 4. HELPER FUNCTIONS (SECURITY DEFINER)
-- =============================================

-- Check if user is a member of an organization
CREATE OR REPLACE FUNCTION public.is_org_member(_user_id UUID, _org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.organization_memberships
        WHERE user_id = _user_id AND organization_id = _org_id
    )
$$;

-- Check if user is an admin of an organization
CREATE OR REPLACE FUNCTION public.is_org_admin(_user_id UUID, _org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.organization_memberships
        WHERE user_id = _user_id AND organization_id = _org_id AND role = 'admin'
    )
$$;

-- Check if user is a member of a team
CREATE OR REPLACE FUNCTION public.is_team_member(_user_id UUID, _team_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.team_memberships
        WHERE user_id = _user_id AND team_id = _team_id
    )
$$;

-- Check if user is a team admin
CREATE OR REPLACE FUNCTION public.is_team_admin(_user_id UUID, _team_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.team_memberships
        WHERE user_id = _user_id AND team_id = _team_id AND role = 'admin'
    )
$$;

-- Get all organization IDs a user belongs to
CREATE OR REPLACE FUNCTION public.get_user_org_ids(_user_id UUID)
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT organization_id FROM public.organization_memberships WHERE user_id = _user_id
$$;

-- =============================================
-- 5. AUTOMATIC PROFILE CREATION TRIGGER
-- =============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', '')
    );
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- 6. UPDATE TIMESTAMP TRIGGERS
-- =============================================

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER update_organizations_updated_at
    BEFORE UPDATE ON public.organizations
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_teams_updated_at
    BEFORE UPDATE ON public.teams
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_tasks_updated_at
    BEFORE UPDATE ON public.tasks
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- =============================================
-- 7. ENABLE RLS ON ALL TABLES
-- =============================================

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_tags ENABLE ROW LEVEL SECURITY;

-- =============================================
-- 8. RLS POLICIES
-- =============================================

-- PROFILES POLICIES
CREATE POLICY "Users can view profiles in their organizations"
    ON public.profiles FOR SELECT
    USING (
        id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.organization_memberships om1
            JOIN public.organization_memberships om2 ON om1.organization_id = om2.organization_id
            WHERE om1.user_id = auth.uid() AND om2.user_id = profiles.id
        )
    );

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- ORGANIZATIONS POLICIES
CREATE POLICY "Users can view their organizations"
    ON public.organizations FOR SELECT
    USING (public.is_org_member(auth.uid(), id));

CREATE POLICY "Authenticated users can create organizations"
    ON public.organizations FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Org admins can update their organization"
    ON public.organizations FOR UPDATE
    USING (public.is_org_admin(auth.uid(), id));

CREATE POLICY "Org admins can delete their organization"
    ON public.organizations FOR DELETE
    USING (public.is_org_admin(auth.uid(), id));

-- ORGANIZATION MEMBERSHIPS POLICIES
CREATE POLICY "Members can view org memberships"
    ON public.organization_memberships FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can add members"
    ON public.organization_memberships FOR INSERT
    WITH CHECK (
        public.is_org_admin(auth.uid(), organization_id) OR
        (user_id = auth.uid() AND NOT EXISTS (SELECT 1 FROM public.organization_memberships WHERE organization_id = organization_memberships.organization_id))
    );

CREATE POLICY "Org admins can update memberships"
    ON public.organization_memberships FOR UPDATE
    USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins or self can delete memberships"
    ON public.organization_memberships FOR DELETE
    USING (
        public.is_org_admin(auth.uid(), organization_id) OR
        user_id = auth.uid()
    );

-- TEAMS POLICIES
CREATE POLICY "Org members can view teams"
    ON public.teams FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can create teams"
    ON public.teams FOR INSERT
    WITH CHECK (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can update teams"
    ON public.teams FOR UPDATE
    USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can delete teams"
    ON public.teams FOR DELETE
    USING (public.is_org_admin(auth.uid(), organization_id));

-- TEAM MEMBERSHIPS POLICIES
CREATE POLICY "Team and org members can view team memberships"
    ON public.team_memberships FOR SELECT
    USING (
        public.is_team_member(auth.uid(), team_id) OR
        EXISTS (
            SELECT 1 FROM public.teams t
            WHERE t.id = team_memberships.team_id
            AND public.is_org_admin(auth.uid(), t.organization_id)
        )
    );

CREATE POLICY "Org admins can manage team memberships"
    ON public.team_memberships FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.teams t
            WHERE t.id = team_memberships.team_id
            AND public.is_org_admin(auth.uid(), t.organization_id)
        )
    );

CREATE POLICY "Org admins can update team memberships"
    ON public.team_memberships FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.teams t
            WHERE t.id = team_memberships.team_id
            AND public.is_org_admin(auth.uid(), t.organization_id)
        )
    );

CREATE POLICY "Org admins or self can delete team memberships"
    ON public.team_memberships FOR DELETE
    USING (
        user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.teams t
            WHERE t.id = team_memberships.team_id
            AND public.is_org_admin(auth.uid(), t.organization_id)
        )
    );

-- TASKS POLICIES
CREATE POLICY "Org members can view tasks"
    ON public.tasks FOR SELECT
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can create tasks"
    ON public.tasks FOR INSERT
    WITH CHECK (
        public.is_org_member(auth.uid(), organization_id) AND
        created_by = auth.uid()
    );

CREATE POLICY "Org members can update tasks"
    ON public.tasks FOR UPDATE
    USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins and creators can delete tasks"
    ON public.tasks FOR DELETE
    USING (
        public.is_org_admin(auth.uid(), organization_id) OR
        created_by = auth.uid()
    );

-- TASK TAGS POLICIES
CREATE POLICY "Users can view task tags in their org"
    ON public.task_tags FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.tasks t
            WHERE t.id = task_tags.task_id
            AND public.is_org_member(auth.uid(), t.organization_id)
        )
    );

CREATE POLICY "Org members can create task tags"
    ON public.task_tags FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.tasks t
            WHERE t.id = task_tags.task_id
            AND public.is_org_member(auth.uid(), t.organization_id)
        )
    );

CREATE POLICY "Org members can delete task tags"
    ON public.task_tags FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.tasks t
            WHERE t.id = task_tags.task_id
            AND public.is_org_member(auth.uid(), t.organization_id)
        )
    );