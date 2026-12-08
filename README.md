# Meu Controle

Aplicativo independente para organização financeira e compras do casal.

## Regras principais
- Acesso inicial sem pedir e-mail, senha ou link: sessão temporária anônima do Supabase.
- Cadastro permanente ficará disponível em uma etapa posterior.
- Financeiro individual e privado por padrão; compartilhamento futuro apenas para consulta.
- Mercado compartilhado por código de convite.
- Não reutiliza recursos, dados ou autenticação do Entre Nós.

## Infraestrutura
- GitHub: `kassyokdms-code/meu-controle`
- Supabase exclusivo: `wqtzjhwwxjpmyusygmml`
- URL: `https://wqtzjhwwxjpmyusygmml.supabase.co`
- Publicação: Cloudflare Pages/Workers independente, a configurar.

## Configuração necessária no Supabase
1. Authentication > Sign In / Providers > habilitar Anonymous Sign-Ins.
2. Executar o SQL de `supabase/schema.sql` no SQL Editor do projeto Meu Controle.
3. Usar somente a chave publishable do projeto Meu Controle no cliente.

## Observação importante
Sessões anônimas ficam vinculadas ao navegador/dispositivo. Se os dados do navegador forem apagados ou outro aparelho for usado, a mesma sessão não poderá ser recuperada até que o cadastro permanente seja implementado e vinculado.
