interface ChatMessage {
  type: 'user' | 'ai';
  content: string;
  images?: File[];
}

interface ChatMessageProps {
  message: ChatMessage;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  if (message.type === 'user') {
    return (
      <div className="flex justify-end">
        <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-md px-4 py-3 max-w-xs">
          <p className="text-sm">{message.content}</p>
          {message.images && message.images.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {message.images.map((image, index) => (
                <div key={index} className="w-12 h-12 rounded-lg overflow-hidden bg-primary-foreground/20">
                  <img
                    src={URL.createObjectURL(image)}
                    alt={`Imagen ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="bg-card border border-border rounded-2xl rounded-tl-md px-4 py-3 max-w-xs shadow-sm">
        <p className="text-sm text-card-foreground">{message.content}</p>
      </div>
    </div>
  );
}
