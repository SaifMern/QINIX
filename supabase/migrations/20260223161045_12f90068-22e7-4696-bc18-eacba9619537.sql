-- Fix: Add missing channel and product_type values to CHECK constraints
ALTER TABLE public.knowledge_base_docs DROP CONSTRAINT knowledge_base_docs_channel_check;
ALTER TABLE public.knowledge_base_docs ADD CONSTRAINT knowledge_base_docs_channel_check
  CHECK (channel = ANY (ARRAY['search_ads','social','display','landing_page','email','affiliate']));

ALTER TABLE public.knowledge_base_docs DROP CONSTRAINT knowledge_base_docs_product_type_check;
ALTER TABLE public.knowledge_base_docs ADD CONSTRAINT knowledge_base_docs_product_type_check
  CHECK (product_type = ANY (ARRAY['sportsbook','casino','exchange','poker','general']));