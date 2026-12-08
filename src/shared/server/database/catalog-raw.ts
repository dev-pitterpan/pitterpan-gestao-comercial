/** Resolve variant media before the product fallback; old exports keep their own image. */
export const bulkVariantRecordSql = `v.data || jsonb_build_object('image', COALESCE(
  (SELECT vm.data->'image' FROM catalog_raw vm WHERE vm.import_id=v.import_id
   AND vm.data->>'__parentId'=v.data->>'id' AND vm.data->'image' IS NOT NULL
   AND vm.data->'image'<>'null'::jsonb ORDER BY vm.line LIMIT 1), v.data->'image'))`;
