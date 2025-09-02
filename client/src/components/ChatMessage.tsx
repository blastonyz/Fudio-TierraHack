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
      <div className="flex justify-end animate-fade-in">
        <div className="chat-bubble chat-bubble-user shadow-lg">
          <p className="text-white leading-relaxed">{message.content}</p>
          {message.images && message.images.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {message.images.map((image, index) => (
                <div key={index} className="w-14 h-14 rounded-xl overflow-hidden bg-white/20 shadow-md">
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
    <div className="flex justify-start animate-fade-in">
      <div className="flex items-start space-x-3">
        <div className="w-8 h-8 food-gradient rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
          <i className="fas fa-robot text-white text-xs"></i>
        </div>
        <div className="chat-bubble chat-bubble-ai shadow-md">
          <p className="text-foreground leading-relaxed">{message.content}</p>
        </div>
      </div>
    </div>
  );
}
