
-- Billwise Invoice
-- Database security configuration
-- Supabase / PostgreSQL

-- 1. Security helper functions

CREATE OR REPLACE FUNCTION public.is_business_member(
    p_business_id UUID
)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.business_members
        WHERE business_id = p_business_id
          AND user_id = (SELECT auth.uid())
    );
$$;

CREATE OR REPLACE FUNCTION public.is_business_admin(
    p_business_id UUID
)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.business_members
        WHERE business_id = p_business_id
          AND user_id = (SELECT auth.uid())
          AND role IN ('owner', 'admin')
    );
$$;

CREATE OR REPLACE FUNCTION public.is_business_creator(
    p_business_id UUID
)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.businesses
        WHERE id = p_business_id
          AND created_by = (SELECT auth.uid())
    );
$$;

GRANT EXECUTE ON FUNCTION public.is_business_member(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_business_admin(UUID)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_business_creator(UUID)
TO authenticated;


-- 2. Enable Row Level Security

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;


-- 3. Profiles policies

CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT TO authenticated
USING (id = (SELECT auth.uid()));

CREATE POLICY "Users can create their own profile"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));


-- 4. Businesses policies

CREATE POLICY "Members can view their businesses"
ON public.businesses FOR SELECT TO authenticated
USING (public.is_business_member(id));

CREATE POLICY "Authenticated users can create businesses"
ON public.businesses FOR INSERT TO authenticated
WITH CHECK (created_by = (SELECT auth.uid()));

CREATE POLICY "Admins can update businesses"
ON public.businesses FOR UPDATE TO authenticated
USING (public.is_business_admin(id))
WITH CHECK (public.is_business_admin(id));

CREATE POLICY "Owners can delete businesses"
ON public.businesses FOR DELETE TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.business_members
        WHERE business_id = id
          AND user_id = (SELECT auth.uid())
          AND role = 'owner'
    )
);


-- 5. Business membership policies

CREATE POLICY "Members can view business membership"
ON public.business_members FOR SELECT TO authenticated
USING (public.is_business_member(business_id));

CREATE POLICY "Business creator can add themselves as owner"
ON public.business_members FOR INSERT TO authenticated
WITH CHECK (
    user_id = (SELECT auth.uid())
    AND role = 'owner'
    AND public.is_business_creator(business_id)
);

CREATE POLICY "Admins can remove memberships"
ON public.business_members FOR DELETE TO authenticated
USING (
    public.is_business_admin(business_id)
    AND user_id <> (SELECT auth.uid())
);


-- 6. Customer policies

CREATE POLICY "Members can view customers"
ON public.customers FOR SELECT TO authenticated
USING (public.is_business_member(business_id));

CREATE POLICY "Members can create customers"
ON public.customers FOR INSERT TO authenticated
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Members can update customers"
ON public.customers FOR UPDATE TO authenticated
USING (public.is_business_member(business_id))
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Members can delete customers"
ON public.customers FOR DELETE TO authenticated
USING (public.is_business_member(business_id));


-- 7. Invoice policies

CREATE POLICY "Members can view invoices"
ON public.invoices FOR SELECT TO authenticated
USING (public.is_business_member(business_id));

CREATE POLICY "Members can create invoices"
ON public.invoices FOR INSERT TO authenticated
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Members can update invoices"
ON public.invoices FOR UPDATE TO authenticated
USING (public.is_business_member(business_id))
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Members can delete invoices"
ON public.invoices FOR DELETE TO authenticated
USING (public.is_business_member(business_id));


-- 8. Invoice item policies

CREATE POLICY "Members can view invoice items"
ON public.invoice_items FOR SELECT TO authenticated
USING (public.is_business_member(business_id));

CREATE POLICY "Members can create invoice items"
ON public.invoice_items FOR INSERT TO authenticated
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Members can update invoice items"
ON public.invoice_items FOR UPDATE TO authenticated
USING (public.is_business_member(business_id))
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Members can delete invoice items"
ON public.invoice_items FOR DELETE TO authenticated
USING (public.is_business_member(business_id));


-- 9. Payment policies

CREATE POLICY "Members can view payments"
ON public.payments FOR SELECT TO authenticated
USING (public.is_business_member(business_id));

CREATE POLICY "Members can create payments"
ON public.payments FOR INSERT TO authenticated
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Members can update payments"
ON public.payments FOR UPDATE TO authenticated
USING (public.is_business_member(business_id))
WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Members can delete payments"
ON public.payments FOR DELETE TO authenticated
USING (public.is_business_member(business_id));


-- 10. Database permissions

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE
ON public.profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.businesses TO authenticated;

GRANT SELECT, INSERT, DELETE
ON public.business_members TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.customers TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.invoices TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.invoice_items TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.payments TO authenticated;
