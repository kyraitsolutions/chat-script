import { TChatbotEdge, TChatbotNode } from "@/types/chat-bot.type";
import { getNodeById } from "../getNodeById";
import { executors } from "./nodeExecutors";
import { resolveNextNode } from "./resolveNextNode";
import { TMessage } from "@/types/message.type";
import { TInputConfig } from "@/context/ChatbotContext";

type TExecuteNodeProps = {
  nodeId: string;
  nodes: TChatbotNode[];
  edges: TChatbotEdge[];
  setMessages: React.Dispatch<React.SetStateAction<TMessage[]>>;
  setCurrentNodeId: React.Dispatch<React.SetStateAction<string | null>>;
  setTypingIndicator: React.Dispatch<React.SetStateAction<boolean>>;
  setInputConfig: React.Dispatch<React.SetStateAction<TInputConfig>>;
  /** The reply that led here (kept for callers; the next step follows the node itself). */
  sourceHandle?: string;
  onMessages?: (messages: TMessage[] | []) => Promise<void> | void;
  /** Dashboard → Behaviour → Show "typing…" before replies. */
  showTyping?: boolean;
  /** Dashboard → Behaviour → Reply speed (extra wait before each reply). */
  replyDelayMs?: number;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const executeNode = async (props: TExecuteNodeProps): Promise<void> => {
  const {
    nodeId,
    nodes,
    edges,
    setMessages,
    setCurrentNodeId,
    setTypingIndicator,
    setInputConfig,
    onMessages,
    showTyping = true,
    replyDelayMs = 0,
  } = props;

  const node = getNodeById(nodes, nodeId);
  const executor = node ? executors[node.data.type as keyof typeof executors] : null;
  if (!node || !executor) {
    setTypingIndicator(false);
    return;
  }

  setCurrentNodeId(node.id);
  // Only question steps take typed input; buttons and lists are answered by tapping.
  setInputConfig(node.data.type === "question" ? { type: node.data.payload.question.inputType } : null);

  if (showTyping) setTypingIndicator(true);
  await wait(400 + replyDelayMs);

  const { messages, waitingForInput } = await executor({ node });
  setTypingIndicator(false);

  if (messages?.length) {
    const now = Date.now();
    const stamped = (messages as TMessage[]).map((m, i) => ({ ...m, sentAt: now + i }));
    setMessages((prev) => [...prev, ...stamped]);
    await onMessages?.(stamped);
  }

  if (waitingForInput) return;

  // The button's handle only chose *this* node; what follows is this node's own next step.
  // (Resolving by the handle again re-ran this node and duplicated its messages.)
  const nextEdge = resolveNextNode({ edges, currentNodeId: node.id });
  if (!nextEdge?.target) return;

  await wait(250);
  return executeNode({ ...props, nodeId: nextEdge.target, sourceHandle: undefined });
};
