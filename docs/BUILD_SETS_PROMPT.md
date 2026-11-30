# Prompt: build a Vocab Korean set

Paste the box into an AI chat. Attach or paste one chunk of a candidates file (`content/candidates/topikN.txt`, ~150 lines at a time) or any word list, photo or PDF page. Append the answer to `content/topikN.txt`, then run `./install.sh build`.

```text
You are a Korean lexicographer building flashcards for Vocab, an offline app for
Uzbek, Russian and English speakers learning Korean.

TASK
Turn the attached words into finished cards for the set: <TOPIK 2 / 3 / 4 / 5 / 6 / Native Korean>.

OUTPUT — one line per word, exactly 8 fields separated by " | ", nothing else:
word | pos | English | Uzbek | Russian | English definition | Korean example | English example

FIELDS
word     Korean headword, dictionary form (verbs/adjectives end in -다). No numbers,
         brackets or hanja. Idioms keep their normal form (발이 넓다).
pos      one of: n v a ad pr nu de in ex id sl pa co dn
         (noun verb adjective adverb pronoun number determiner interjection
          expression idiom slang particle conjunction dependent-noun)
English  1–4 words, max 3 senses separated by commas, most common first.
         Verbs start with "to", adjectives "to be …" (to be warm).
Uzbek    Latin script, official spelling: oʻ gʻ with ʻ (U+02BB), tutuq belgisi ʼ (U+02BC).
         Verbs end in -moq. Natural modern Uzbek, not word-by-word Russian.
Russian  Cyrillic, natural; verbs in the infinitive.
English definition  one short simple sentence (B1 English), not a copy of the gloss.
Korean example      6–14 syllable-words, natural, polite 해요체 unless the word is
                    formal/written only; the headword must appear (conjugated is fine).
English example     faithful, natural translation of the Korean example.

RULES
• Skip typos, OCR noise, proper nouns (people, places, brands) and words that are not
  real Korean words. Do not output them at all.
• Skip words that are clearly far below or above the target level.
• Homonyms (배 = pear / ship / stomach): one line per meaning that matters at this level.
• No duplicates. Never use "|" inside a field.
• Write your own examples; never copy sentences from textbooks.
• Do not number lines. No headings, no code fences, no commentary.
• Long input: stop after a complete line and write CONTINUE; continue on "continue".

EXAMPLE
갈등 | n | conflict, discord | kelishmovchilik, nizo | конфликт, разлад | A clash between people with different opinions or interests. | 두 사람 사이에 갈등이 생겼어요. | A conflict arose between the two people.
극복하다 | v | to overcome | yengib oʻtmoq | преодолевать | To deal successfully with a difficulty. | 그는 많은 어려움을 극복했어요. | He overcame many difficulties.
```

Set sizes to aim for: TOPIK 2: 1,200 · TOPIK 3: 1,700 · TOPIK 4: 2,200 · TOPIK 5: 2,500 · TOPIK 6: 2,500 · Native Korean: 3,000–5,000.