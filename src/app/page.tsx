"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type FileUIPart } from "ai";
import {
  AtomIcon,
  DnaIcon,
  FlaskConicalIcon,
  LightbulbIcon,
  PlusIcon,
  SigmaIcon,
  UserIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  Attachment,
  AttachmentHoverCard,
  AttachmentHoverCardContent,
  AttachmentHoverCardTrigger,
  AttachmentInfo,
  AttachmentPreview,
  AttachmentRemove,
  Attachments,
} from "@/components/ai-elements/attachments";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Loader } from "@/components/ai-elements/loader";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputFooter,
  PromptInputHeader,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input";
import { Response } from "@/components/ai-elements/response";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

const SUGGESTIONS = [
  {
    icon: AtomIcon,
    subject: "Physics",
    text: "Explain Newton's three laws of motion with examples",
  },
  {
    icon: FlaskConicalIcon,
    subject: "Chemistry",
    text: "What's the difference between ionic and covalent bonds?",
  },
  {
    icon: DnaIcon,
    subject: "Biology",
    text: "How does the human circulatory system work?",
  },
  {
    icon: SigmaIcon,
    subject: "Math",
    text: "How do I solve a quadratic equation step by step?",
  },
];

const AssistantAvatar = () => (
  <Avatar className="size-8 shrink-0 border shadow-sm">
    <AvatarFallback className="bg-primary/10 text-primary">
      <LightbulbIcon className="size-4" />
    </AvatarFallback>
  </Avatar>
);

const UserAvatar = () => (
  <Avatar className="size-8 shrink-0 border shadow-sm">
    <AvatarFallback className="bg-secondary text-foreground">
      <UserIcon className="size-4" />
    </AvatarFallback>
  </Avatar>
);

// Preview of pending uploads inside the prompt input (before sending).
const PendingAttachments = () => {
  const attachments = usePromptInputAttachments();

  if (attachments.files.length === 0) {
    return null;
  }

  return (
    <PromptInputHeader>
      <Attachments variant="inline">
        {attachments.files.map((file) => (
          <Attachment
            data={file}
            key={file.id}
            onRemove={() => attachments.remove(file.id)}
          >
            <AttachmentHoverCard>
              <AttachmentHoverCardTrigger>
                <AttachmentPreview />
              </AttachmentHoverCardTrigger>
              <AttachmentHoverCardContent>
                <AttachmentInfo showMediaType />
              </AttachmentHoverCardContent>
            </AttachmentHoverCard>
            <AttachmentInfo />
            <AttachmentRemove />
          </Attachment>
        ))}
      </Attachments>
    </PromptInputHeader>
  );
};

// Preview of attachments that were sent with a message.
const MessageAttachments = ({
  messageId,
  files,
}: {
  messageId: string;
  files: FileUIPart[];
}) => {
  if (files.length === 0) {
    return null;
  }

  return (
    <Attachments variant="grid">
      {files.map((file) => {
        const id = file.url ?? `${messageId}-${file.filename ?? "attachment"}`;

        return (
          <Attachment data={{ ...file, id }} key={id}>
            <AttachmentPreview />
            <AttachmentInfo showMediaType />
          </Attachment>
        );
      })}
    </Attachments>
  );
};

export default function Chat() {
  const { messages, sendMessage, status, error, setMessages } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      // api: "http://localhost:8081/api/qa/ai-question",
    }),
  });
  const [text, setText] = useState<string>("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (message: PromptInputMessage) => {
    const hasText = Boolean(message.text);
    const hasAttachments = Boolean(message.files?.length);

    if (!(hasText || hasAttachments)) {
      return;
    }

    sendMessage({
      text: message.text || "Sent with attachments",
      files: message.files,
    });
    setText("");
  };

  const handleSuggestion = (suggestion: string) => {
    sendMessage({ text: suggestion });
    setText("");
  };

  const hasMessages = messages.length > 0;
  const isThinking = status === "submitted";

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-muted/20">
      <header className="flex items-center justify-between gap-2 border-b bg-background/80 px-3 py-3 backdrop-blur sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-sm">
            <LightbulbIcon className="size-5" />
          </div>
          <div className="min-w-0 leading-tight">
            <h1 className="truncate font-semibold text-base">Doubts Bot</h1>
            <p className="truncate text-muted-foreground text-xs">
              Your all-subject doubt solver
            </p>
          </div>
        </div>
        <Button
          className="shrink-0"
          disabled={!hasMessages}
          onClick={() => setMessages([])}
          size="sm"
          variant="ghost"
        >
          <PlusIcon className="size-4" />
          <span className="hidden sm:inline">New chat</span>
        </Button>
      </header>

      <Conversation className="flex-none grow shrink-1">
        <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-3 py-4 sm:gap-8 sm:px-4">
          {hasMessages ? (
            <>
              {messages.map((m) => {
                const isUser = m.role === "user";
                const parts = m.parts ?? [];
                const fileParts = parts.filter(
                  (part): part is FileUIPart => part.type === "file",
                );

                return (
                  <Message
                    className="flex-row items-start gap-3"
                    from={m.role}
                    key={m.id}
                  >
                    {isUser ? <UserAvatar /> : <AssistantAvatar />}
                    <MessageContent>
                      <MessageAttachments files={fileParts} messageId={m.id} />
                      {parts.map((part, idx) =>
                        part.type === "text" ? (
                          <Response key={`${m.id}-text-${idx}`}>
                            {part.text}
                          </Response>
                        ) : null,
                      )}
                    </MessageContent>
                  </Message>
                );
              })}

              {isThinking ? (
                <Message
                  className="flex-row items-start gap-3"
                  from="assistant"
                >
                  <AssistantAvatar />
                  <MessageContent>
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Loader size={16} />
                      <span>Thinking…</span>
                    </div>
                  </MessageContent>
                </Message>
              ) : null}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-5 px-2 py-10 text-center sm:gap-6 sm:px-4 sm:py-12">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-sm sm:size-14">
                <LightbulbIcon className="size-6 sm:size-7" />
              </div>
              <div className="space-y-2">
                <h2 className="font-semibold text-lg sm:text-xl">
                  Got a doubt? Ask away.
                </h2>
                <p className="mx-auto max-w-md text-muted-foreground text-sm">
                  Stuck on a question from Physics, Chemistry, Biology, Math or
                  any other subject? Ask Doubts Bot for a clear, step-by-step
                  explanation.
                </p>
              </div>
              <div className="grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((suggestion) => {
                  const Icon = suggestion.icon;

                  return (
                    <button
                      className="group flex items-start gap-3 rounded-xl border bg-background p-3 text-left transition hover:border-primary/50 hover:bg-accent"
                      key={suggestion.text}
                      onClick={() => handleSuggestion(suggestion.text)}
                      type="button"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </span>
                      <span className="space-y-0.5">
                        <span className="block font-medium text-primary text-xs">
                          {suggestion.subject}
                        </span>
                        <span className="block text-foreground text-sm">
                          {suggestion.text}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t bg-background/80 backdrop-blur">
        <div className="mx-auto w-full max-w-3xl p-3 sm:p-4">
          <PromptInput
            className="rounded-2xl shadow-sm"
            globalDrop
            multiple
            onSubmit={handleSubmit}
          >
            <PendingAttachments />
            <PromptInputTextarea
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask your doubt from any subject…"
              ref={textareaRef}
              value={text}
            />
            <PromptInputFooter>
              <PromptInputTools>
                <PromptInputActionMenu>
                  <PromptInputActionMenuTrigger />
                  <PromptInputActionMenuContent>
                    <PromptInputActionAddAttachments />
                  </PromptInputActionMenuContent>
                </PromptInputActionMenu>
              </PromptInputTools>
              <PromptInputSubmit
                disabled={!text && status !== "streaming"}
                status={status}
              />
            </PromptInputFooter>
          </PromptInput>
          {error ? (
            <p className="px-1 pt-2 text-destructive text-sm">
              {error.message}
            </p>
          ) : (
            <p className="px-1 pt-2 text-center text-muted-foreground text-xs">
              Doubts Bot can make mistakes. Double-check important answers
              before your exam.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
