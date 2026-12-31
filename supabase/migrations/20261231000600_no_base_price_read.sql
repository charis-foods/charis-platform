-- Part P, PR 4b (ARCHITECTURE §P4, PRD AC-81.3): a distributor no longer reads the base price list. The portal reads the
-- price each distributor pays from my_prices() (PR 4, live before this one), so this release changes nothing they see.
drop policy distributor_read on public.variant_prices;
