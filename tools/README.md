# Drafting concept images

`generate-image.cjs` asks OpenAI or Google Gemini for one concept image and saves it for review. It runs on a contributor's own computer. The student app never loads it, and it opens no server or public endpoint.

**As of 23 December 2026, the live path has never been used.** Only the dry run and mocked tests have run, and no image in this project came from this tool.

## Try it without a key

```sh
node tools/generate-image.cjs --provider openai --model gpt-image-2.6-flare --name mango-toss --prompt "Concept sketch of a mango in flight" --set size=1536x1024 --set quality=medium
```

This prints the request and stops. For Gemini, use `--provider gemini --model gemini-nano-banana-3 --set aspect_ratio=3:2 --set image_size=1K`. Run the tests with `node tools/generate-image.test.cjs`. Neither command needs a key or a connection.

## Send a real request

Adding `--send` makes one paid request. A coding agent needs a person's approval each time.

1. Set your own key as `OPENAI_API_KEY` or `GEMINI_API_KEY` for the current shell session. Never put a key in this repository, a prompt, an issue or the app.
2. Check the model and price on the provider's pages. Both change often, so the tool has no default model.
3. Keep personal, confidential and unpublished material out of the prompt.

The tool sends one request and never retries. If a request ends without a clear answer, check your usage page first, because it may have been billed. The image and a JSON record go to `design/generated/`, which Git ignores. Existing files are never overwritten.

## OpenAI and Gemini compared

Read from the official pages on 23 December 2026. Recheck them before paying.

| | OpenAI | Google Gemini |
| --- | --- | --- |
| Interface | [Images API](https://developers.openai.com/api/docs/guides/image-generation) | [Interactions API](https://aistudio.google.com/docs/image-generation). Google [recommends it](https://aistudio.google.com/docs/interactions-overview) for new projects and calls `generateContent` legacy. |
| Current models | `gpt-image-2.6-flare` for fast drafts, `gpt-image-2.6-sunburst` for detailed work, and the older 2.5 pair | `gemini-nano-banana-3`, `gemini-nano-banana-2.1` |
| [Retiring](https://developers.openai.com/api/docs/deprecations) | `gpt-image-2` on 10 February 2027. Earlier GPT Image and DALL·E models are gone. | [`gemini-2.5-flash-image`](https://aistudio.google.com/docs/deprecations) on 15 March 2027. Imagen is gone. |
| Options for `--set` | `size`, `quality`, `background` | `aspect_ratio`, `image_size` |
| [Price](https://developers.openai.com/api/docs/pricing) of one landscape image | US$0.034 at medium quality with 2.6. From US$0.005 (2.5, low) to US$0.165 (max). | [US$0.034 at 1K](https://aistudio.google.com/docs/pricing), 0.050 at 2K, 0.113 at 4K. Thinking is billed too. No free tier. |
| Origin marks | [C2PA metadata and a SynthID watermark](https://help.openai.com/en/articles/8912793-c2pa-and-synthid-in-openai-generated-images) | SynthID watermark |
| Your data | [Not used for training](https://developers.openai.com/api/docs/guides/your-data) unless you opt in. Logs are kept for 30 days. | Not used to improve products on the paid tier. Requests are stored by default, so the tool sends `store: false`. |
| Access | May require organization verification | [Users must be 18 or older](https://aistudio.google.com/docs/terms). Google also bars apps likely to be used by minors, one more reason to keep this out of the app. |

Draft prices are close, so use whichever account you already have and start with the cheapest setting.

## Review before use

A generated image is a draft, never evidence. These models can invent structure while looking convincing. The labs stay built from equations and cited data. Never change a model to match an image.

1. Compare the image with a primary or college-level source. Check counts, proportions, labels, directions and handedness.
2. Fill in the `review` block of its JSON record: reviewer, date, what was checked against which source, and the approved use.
3. Have someone other than the prompt's author approve it.
4. Keep the origin marks. Editing or converting a file can strip C2PA metadata, so keep the original.
5. To publish it, copy the approved file into the app, add it to `PUBLIC` in `preview.py`, credit the provider, model and date in the main README, and label it as an AI-generated illustration wherever students see it. Never present it as a photograph, micrograph or measurement.
