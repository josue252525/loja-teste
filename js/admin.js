GRANT EXECUTE ON FUNCTION public.criar_pedido(text, jsonb)
TO anon, authenticated;

GRANT UPDATE ON public.pedidos
TO authenticated;

CREATE POLICY "admin pode atualizar pedidos"
ON public.pedidos
FOR UPDATE
TO authenticated
USING (eh_admin())
WITH CHECK (eh_admin());
