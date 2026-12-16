// Public exports for the OpenRouter AI layer, prompts, and blueprint validation.
export {
  MAX_BLUEPRINT_REPAIR_ATTEMPTS,
  formatBlueprintValidationErrors,
  validateAndRepairBlueprint,
  validateBlueprintCandidate,
  type BlueprintValidationResult,
  type ValidateAndRepairInput,
  type ValidateAndRepairOutput,
} from "./blueprint-validation";
export {
  OPENROUTER_BASE_URL,
  createChatModel,
  createEmbeddingModel,
  createSiteCodeModel,
  createStreamingReplyModel,
  createStructuredBlueprintModel,
  extractJsonFromText,
  extractModelName,
  getChatModels,
  mapAiError,
  withAiRetry,
  type CreateChatModelOptions,
  type CreateEmbeddingModelOptions,
} from "./openrouter";
export {
  buildGenerateBlueprintMessages,
  buildRepairBlueprintMessages,
  buildReplySystemPrompt,
  buildReplyUserPrompt,
  buildUnderstandRequestMessages,
  type PromptMessageTuple,
} from "./prompts";
