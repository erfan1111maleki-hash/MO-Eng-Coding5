name: Regenerate natural voices

on:
  workflow_dispatch:

permissions:
  contents: write
  actions: write

jobs:
  voices:
    runs-on: ubuntu-latest
    timeout-minutes: 60
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'

      - name: Install edge-tts
        run: pip install edge-tts

      - name: Generate all guide clips
        run: python scripts/regenerate_voices.py

      - name: Commit new clips
        run: |
          git config user.name "github-actions"
          git config user.email "github-actions@users.noreply.github.com"
          git add -A src/voice
          git commit -m "Regenerate guide voices with natural neural voices" || echo "nothing to commit"
          git push

      - name: Start Windows build
        env:
          GH_TOKEN: ${{ github.token }}
        run: gh workflow run build-windows.yml --ref "${{ github.ref_name }}"
