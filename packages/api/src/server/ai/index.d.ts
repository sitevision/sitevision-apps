import type { Node } from '../../types/javax/jcr/Node';

/**
 * Represents a text part of a message.
 */
export interface TextPart {
  type: 'text';
  text: string;
}

/**
 * Represents an image part of a message.
 */
export interface ImagePart {
  type: 'image';
  image: string;
  mimeType: string;
}

/**
 * Represents a message in an AI conversation.
 */
export interface Message {
  /**
   * The role of the entity generating the message.
   * - `system`: Provides context or instructions.
   * - `user`: Represents the end user.
   * - `assistant`: Represents the AI model.
   */
  role: 'system' | 'user' | 'assistant';

  /**
   * The actual content of the message.
   * Can be either a string or an array of text and image parts.
   */
  content: string | Array<TextPart | ImagePart>;
}

/**
 * A JSON-serializable primitive value.
 */
export type JSONPrimitive = string | number | boolean | null;

/**
 * A JSON-serializable value.
 */
export type JSONValue = JSONPrimitive | JSONObject | JSONArray;

/**
 * A JSON-serializable object.
 */
export interface JSONObject {
  [key: string]: JSONValue;
}

/**
 * A JSON-serializable array.
 */
export interface JSONArray extends Array<JSONValue> {}

/**
 * A JSON schema definition.
 */
export interface JSONSchema {
  type:
    | 'string'
    | 'number'
    | 'integer'
    | 'boolean'
    | 'null'
    | 'array'
    | 'object';
  description?: string;
  enum?: readonly JSONPrimitive[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  items?: JSONSchema;
  minItems?: number;
  maxItems?: number;
  properties?: Record<string, JSONSchema>;
  required?: readonly string[];
  additionalProperties?: boolean;
  nullable?: boolean;
  format?: string;
  default?: JSONValue;
}

type ResponseSchemaValue =
  | JSONPrimitive
  | readonly ResponseSchemaValue[]
  | { readonly [keyword: string]: ResponseSchemaValue };

/**
 * A JSON schema for a structured response. The root must describe an object.
 * When `type` is omitted, an object keyword can identify the root type.
 */
export type ResponseSchema = Record<string, ResponseSchemaValue> & {
  type?: 'object';
} & (
    | { type: 'object' }
    | { properties: Record<string, ResponseSchemaValue> }
    | { required: readonly string[] }
    | { additionalProperties: boolean | Record<string, ResponseSchemaValue> }
  );

/**
 * The JSON schema used to define tool parameters.
 */
export interface ToolParametersSchema extends JSONSchema {
  type: 'object';
  properties: Record<string, JSONSchema>;
  required?: readonly string[];
  additionalProperties?: boolean;
}

/**
 * A tool that can be invoked by the model.
 */
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: ToolParametersSchema;
  /**
   * Requests strict enforcement of the tool's input schema by the provider.
   * Set to `false` to disable strict mode or omit to use the provider's default.
   *
   * @since Sitevision 2027.01.1
   */
  strict?: boolean;
  execute: (parameters: any) => unknown;
}

/**
 * A tool call made by the model.
 */
export interface ToolCall {
  type: 'tool-call';
  toolCallId: string;
  toolName: string;
  input: JSONObject;
}

/**
 * A tool result returned to the model.
 */
export interface ToolResult {
  type: 'tool-result';
  toolCallId: string;
  toolName: string;
  result: JSONValue;
  /**
   * Structured output available only for MCP tools that return structured content.
   */
  structuredContent?: JSONValue;
}

/**
 * Valid values for the maximum number of tool execution rounds.
 */
export type MaxToolExecutionRounds = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/**
 * Requested reasoning effort for models that support it. Use `default` to
 * preserve the provider's default behavior.
 */
export type ReasoningEffort =
  | 'default'
  | 'none'
  | 'minimal'
  | 'low'
  | 'medium'
  | 'high'
  | 'xhigh'
  | 'max';

/**
 * Options for generating text using an AI model.
 */
export interface GenerateTextOptions {
  /**
   * Messages that form the conversation context.
   */
  messages: Message[];

  /**
   * Maximum duration (in milliseconds) before timing out.
   * The default value and valid range are environment-dependent and can be
   * configured via a system property. If not explicitly set, the system
   * determines an appropriate timeout value.
   */
  timeout?: number;

  /**
   * The maximum number of tokens (words/word fragments) the model can generate.
   */
  maxTokens?: number;

  /**
   * Controls response randomness:
   * - Lower values (e.g., 0) make responses deterministic.
   * - Higher values (e.g., 1) increase variability.
   */
  temperature?: number;

  /**
   * Reduces repeated token usage in generated text.
   * Higher values promote more diverse output.
   */
  frequencyPenalty?: number;

  /**
   * The reasoning effort to request from a supported model.
   *
   * @since Sitevision 2027.01.1
   */
  reasoningEffort?: ReasoningEffort;

  /**
   * The JSON schema to use for structured output from a supported model.
   *
   * @since Sitevision 2027.01.1
   */
  responseSchema?: ResponseSchema;

  /**
   * Tools that the model may invoke during generation.
   */
  tools?: ReadonlyArray<ToolDefinition>;

  /**
   * The maximum number of tool execution rounds allowed during generation.
   * Valid values are integers between 1 and 10. Default is 5.
   */
  maxToolExecutionRounds?: MaxToolExecutionRounds;

  /**
   * Whether to save tool calls and their results in chat memory for later
   * turns. Defaults to `true` and only applies when chat memory is enabled.
   * With `false`, the model can still use tool results during this request.
   */
  persistToolMessages?: boolean;
}

/**
 * Result object for text generation.
 */
export interface GenerateTextResult {
  /**
   * The generated text output from the AI model.
   */
  text: string;

  /**
   * Contains an error message if something went wrong, otherwise an empty string.
   */
  error: string;

  /**
   * The reason why the generation process stopped.
   * Possible values:
   * - `stop`: Completed successfully.
   * - `length`: Stopped due to reaching max tokens.
   * - `error`: Failed unexpectedly.
   * - `other`: Other reasons (model/system behavior).
   */
  finishReason: string;

  /**
   * (Optional) Token usage statistics for this request.
   */
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };

  /**
   * Tool calls made by the model during the request, if any.
   */
  toolCalls?: ToolCall[];

  /**
   * Tool results returned during the request, if any.
   */
  toolResults?: ToolResult[];
}

/**
 * Options for streaming text from an AI model.
 */
export interface StreamTextOptions {
  /**
   * Messages that form the conversation context.
   */
  messages: Message[];

  /**
   * Maximum duration (in milliseconds) before timing out.
   * The default value and valid range are environment-dependent and can be
   * configured via a system property. If not explicitly set, the system
   * determines an appropriate timeout value.
   */
  timeout?: number;

  /**
   * The maximum number of tokens (words/word fragments) the model can generate.
   */
  maxTokens?: number;

  /**
   * Controls response randomness:
   * - Lower values (e.g., 0) make responses deterministic.
   * - Higher values (e.g., 1) increase variability.
   */
  temperature?: number;

  /**
   * Reduces repeated token usage in generated text.
   * Higher values promote more diverse output.
   */
  frequencyPenalty?: number;

  /**
   * The reasoning effort to request from a supported model.
   *
   * @since Sitevision 2027.01.1
   */
  reasoningEffort?: ReasoningEffort;

  /**
   * The JSON schema to use for structured output from a supported model.
   *
   * @since Sitevision 2027.01.1
   */
  responseSchema?: ResponseSchema;

  /**
   * Tools that the model may invoke during generation.
   */
  tools?: ReadonlyArray<ToolDefinition>;

  /**
   * The maximum number of tool execution rounds allowed during generation.
   * Valid values are integers between 1 and 10. Default is 5.
   */
  maxToolExecutionRounds?: MaxToolExecutionRounds;

  /**
   * Whether to save tool calls and their results in chat memory for later
   * turns. Defaults to `true` and only applies when chat memory is enabled.
   * With `false`, the model can still use tool results during this request.
   */
  persistToolMessages?: boolean;

  /**
   * Callback function that is triggered for each received token.
   * The function receives the token as a string.
   *
   * @param token The streamed token received from the AI model.
   */
  onChunk: (token: string) => void;

  /**
   * Callback function triggered when the streaming operation completes.
   *
   * @param result The final result of the stream operation.
   */
  onFinish: (result: StreamFinishResult) => void;
}

/**
 * Contains token usage information for the request. Note that usage may vary and may not be supported by some models.
 */
export type UsageInfo = {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
};

/**
 * Final result object for a streaming text operation.
 */
export interface StreamFinishResult {
  /**
   * Always an empty string (for structural consistency with `GenerateTextResult`).
   */
  text: string;

  /**
   * Contains an error message if something went wrong, otherwise an empty string.
   */
  error: string;

  /**
   * The reason why the streaming process stopped.
   * Possible values:
   * - `stop`: Completed successfully.
   * - `length`: Stopped due to reaching max tokens.
   * - `error`: Failed unexpectedly.
   * - `other`: Other reasons (model/system behavior).
   */
  finishReason: string;

  /**
   * Token usage statistics for this request.
   */
  usage: UsageInfo;

  /**
   * Tool calls made by the model during the request, if any.
   */
  toolCalls?: ToolCall[];

  /**
   * Tool results returned during the request, if any.
   */
  toolResults?: ToolResult[];
}

/**
 * AI SDK for interacting with Large Language Models (LLMs).
 */
export interface AI {
  /**
   * Generates text based on provided messages.
   *
   * @param llmConfiguration The AI model configuration node.
   * @param options Options for text generation.
   * @returns The generated text result.
   */
  generateText(
    llmConfiguration: Node,
    options: GenerateTextOptions
  ): GenerateTextResult;

  /**
   * Streams generated text from an AI model.
   *
   * This function does not return a value. Instead, it processes streamed responses
   * using the provided `onChunk` and `onFinish` callback functions.
   *
   * @param llmConfiguration The AI model configuration node.
   * @param options Options for streaming text.
   */
  streamText(llmConfiguration: Node, options: StreamTextOptions): void;
}

declare namespace AI {}

/**
 * The AI SDK instance.
 */
declare var ai: AI;

export default ai;
