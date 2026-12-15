BEGIN;
CREATE OR REPLACE FUNCTION public.get_today_inventory_availability(p_inventory_ids uuid[])
RETURNS TABLE(inventory_id uuid, available_quantity integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE v_today date := (now() AT TIME ZONE 'Asia/Seoul')::date;
BEGIN
 IF NOT public.is_active_member() THEN RAISE EXCEPTION '조회 권한이 없습니다.'; END IF;
 IF coalesce(cardinality(p_inventory_ids),0)>50 THEN RAISE EXCEPTION '최대 50개까지 조회 가능합니다.'; END IF;
 RETURN QUERY SELECT i.id, public.get_available_quantity(i.id,v_today,v_today,NULL::uuid)
 FROM public.inventory i WHERE i.id = ANY(p_inventory_ids) AND i.deleted_at IS NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.get_today_inventory_availability(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_today_inventory_availability(uuid[]) TO authenticated;
COMMIT;
