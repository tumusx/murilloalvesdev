---
title: "Git Hooks: Economize tempo e evite dores de cabeça no CI"
subtitle: "Ser engenheiro de software é um desafio, desde pensar na integração entre sistemas até configurar seu ambiente de desenvolvimento para poder trabalhar. Na engenharia de software, é..."
date: "2025-09-10"
tags: ["Engenharia", "Git", "Produtividade"]
featured: true
coverAccent: "emerald"
coverImage: "https://cdn-images-1.medium.com/max/600/0*vk8cBubmh6jnPqFk.png"
source: "Medium"
originalUrl: "https://medium.com/@tumusx/git-hooks-economize-tempo-e-evite-dores-de-cabe%C3%A7a-no-ci-00a0663ef90c"
---

Ser engenheiro de software é um desafio, desde pensar na integração entre sistemas até configurar seu ambiente de desenvolvimento para poder trabalhar. Na engenharia de software, é notório que todo tempo que possa ser economizado resulta em maior foco em outros pontos e até em redução de custos.

Imagine que você é um engenheiro de software e entrega 20 story points por sprint. Suas tasks já estão definidas e você só precisa colocar a mão na massa. Porém, se o seu ambiente de desenvolvimento for complexo, você poderá gastar mais tempo apenas configurando e ajustando sua jornada de trabalho.

Hoje, tudo que possa ser otimizado de forma simples e de baixo custo vale a pena ser discutido e implementado.

Este artigo demonstra como **economizar tempo ao subir código para o repositório** utilizando Git Hooks.

### O que são Git Hooks?

Git Hooks são scripts que são executados automaticamente a partir de determinados eventos do Git, seja **antes ou depois de uma ação**, permitindo executar tarefas automatizadas.

### Tipos mais comuns de Git Hooks

- **pre-push**: Executado antes de enviar commits para o repositório remoto.
- **pre-commit**: Executado antes de criar um commit.

Neste artigo, iremos demonstrar apenas o **pre-commit**, mas para mais informações, recomendo consultar a [documentação oficial do Git Hooks](https://git-scm.com/book/en/v2/Customizing-Git-Git-Hooks).

### Usando o pre-commit para identificar falhas de lint

Para criar um pre-commit, siga estas etapas:

1. Acesse a pasta .git/hooks do seu projeto
2. Crie o arquivo pre-commit dentro da pasta .git/hooks
3. Habilite a permissão de execução do arquivo:
**Mac/Linux**: chmod +x .git/hooks/pre-commit
**Windows**: bash .git/hooks/pre-commit

Exemplo de script que roda um lint por pastas que foram modificadas:

```bash
#!/bin/bash
# Vai para a raiz do projeto
cd "$(git rev-parse - show-toplevel)" || exit 1
echo "🔍 Detectando arquivos/diretórios alterados…"
# Pega todos os arquivos modificados, staged ou não
FILES=$(git diff - name-only)
# Lista de diretórios únicos
MODULES=()
for file in $FILES; do
 # Pega caminho até a primeira pasta antes de /src/ ou equivalente
 if [[ "$file" =~ ^(.+)/ ]]; then
 module_path="${BASH_REMATCH[1]}"
 module=":${module_path//\//:}"
 [[ ! " ${MODULES[@]} " =~ " ${module} " ]] && MODULES+=("$module")
 fi
done
if [ ${#MODULES[@]} -eq 0 ]; then
 echo "Nenhum diretório detectado para rodar verificações."
 exit 0
fi
# Exemplo de execução de verificações (substitua por lint, testes, etc.)
for module in "${MODULES[@]}"; do
 echo "🔹 Rodando verificações em $module…"
 # ./gradlew "$module:lint" || exit 1
done
echo "✅ Todos os módulos passaram."
```

### Como funciona

1. O script muda para a raiz do repositório.
2. Detecta todos os arquivos modificados, mesmo os não staged, para testes rápidos.
3. Identifica os diretórios únicos afetados.
4. Executa as verificações apenas nos diretórios modificados, tornando o pre-commit **mais rápido e eficiente**.

### Bônus: Contador de linhas adicionadas no terminal

Além do Git Hooks, você pode aumentar sua produtividade **vendo quantas linhas foram adicionadas** antes do commit.
Isso não faz parte do Git Hooks, mas é um ótimo **feedback visual** para o desenvolvimento.

Exemplo **em** Shell/Zsh

```bash
git_line_count() {
  local count
  # Soma apenas linhas adicionadas
  count=$({ git diff --cached --numstat; git diff --numstat; } \
    | awk '{ a+=$1 } END {print a}')

  if [ -n "$count" ] && [ "$count" -ne 0 ]; then
    local line="linhas"
    local added="adicionadas"
    [ "$count" -eq 1 ] && line="linha" && added="adicionada"

    # cor verde e emoji para visualização
    echo "%{$fg_bold[green]%}${count} ${line} ${added} ✍️%{$reset_color%}"
  fi
}

git_prompt_info_custom() {
  local base="$(git_prompt_info)"
  local count="$(git_line_count)"
  if [ -n "$base" ]; then
    if [ -n "$count" ]; then
      echo "${base} ${count}"
    else
      echo "$base"
    fi
  fi
}

PROMPT='%{$fg_bold[red]%}➜ %{$fg_bold[blue]%}%c %{$fg_bold[cyan]%}$(git_prompt_info_custom)%{$reset_color%} '
```
