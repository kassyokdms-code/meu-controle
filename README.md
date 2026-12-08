# Meu Controle

Aplicativo independente para organização financeira e compras do casal.

## Regras principais
- Acesso inicial sem pedir e-mail, senha ou link: sessão temporária anônima do Supabase.
- Cadastro permanente será adicionado depois e vinculado à sessão existente.
- Financeiro individual e privado por padrão; compartilhamento opcional apenas para consulta.
- Mercado compartilhado entre o casal.
- Não reutiliza recursos, dados ou autenticação do Entre Nós.

## Infraestrutura
- GitHub: https://github.com/kassyokdms-code/meu-controle
- Supabase exclusivo: `wqtzjhwwxjpmyusygmml`
- URL: `https://wqtzjhwwxjpmyusygmml.supabase.co`
- Biblioteca: `@supabase/supabase-js@2.105.0`
- Hospedagem: Cloudflare Workers Static Assets
- Arquivos públicos: `public/`
- Configuração de publicação: `wrangler.jsonc`
- Comando de publicação: `npx wrangler deploy`

## Configuração necessária
1. No Supabase do Meu Controle, habilitar Authentication > Sign In / Providers > Anonymous Sign-Ins.
2. Não executar `supabase/schema.sql`: o banco já contém as tabelas, políticas e funções criadas na etapa anterior.
3. Usar somente a chave publishable do projeto Meu Controle no cliente.

## Observação sobre a sessão temporária
A sessão anônima fica vinculada ao navegador/dispositivo. Se os dados do navegador forem apagados ou outro aparelho for usado, a mesma sessão não poderá ser recuperada até que o cadastro permanente seja implementado e vinculado.
