# Takku Lesson Authoring Guidelines

Read this document before adding or modifying lesson content.

- Use the existing Lesson Reader templates and shared components for instructions, speech bubbles, TTS, typography, grammar tables, and reference sheets. Display instructions in the interface language. Keep the original study text and examples in their source languages.
- Author study phrases with `kind: 'phrases'` and bilingual speech-bubble dialogue with `dialogue-group`. These templates use the shared `PhraseBubble` and Estonian pronunciation path. Reuse `QuestionPrompt` for exercise bubbles and use its plain mode when the exercise requires silence. See [the Lesson Reader contract](lesson-templates.md#учебные-фразы-и-облачка).
- Keep the textbook order and source page and exercise metadata. Use stable IDs for parts, questions, answers, and vocabulary. Keep existing IDs when transforming a published exercise. Record source ambiguities for review.
- Put side-glossary entries into a VocabularyAssessment immediately after their theory section. Preserve the source glosses and forms and use existing catalog UUIDs. Check that each lemma appears only once as a new word in the lesson. Keep grammatical examples in theory.
- Use the blue grammar table style for inflections and reference sheets. Use the dictionary pattern for simple glosses. Attach one reference trigger beside the exercise heading.
- For selection tasks, use explicit canonical answers and unambiguous distractors with comparable structure and formatting. In a negative-form question with an implicit gap spanning the negation, put the negative particle in every option. Keep the visible choice bank small and ensure all authored alternatives are accepted.
- In WordOrder, preserve source punctuation in the data and hide sentence-final punctuation on the chips. Preserve internal signs and distinct IDs for repeated tokens.
- Use FreeTextTranslation for independent written translation. Provide a nonempty explicit accepted-answer list. Compare normalized case, whitespace, and terminal punctuation while preserving spelling, Estonian letters, grammatical forms and word order.
- Use the shared retry queue for scored questions. Preserve first-pass errors in statistics. Skip retry for theory and vocabulary assessments. Present a repeated question using the same layout as its first appearance.
- Run the content and engine tests, TypeScript, lint, and production build. In the browser, check saved progress and retry, reference dialog behavior, audio, keyboard access, and the layout at 320, 375, 390 and 430 px plus desktop. Use iPhone Safari for physical keyboard overlap and audio playback where available.
