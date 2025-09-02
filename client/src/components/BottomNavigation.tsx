import { useLocation } from "wouter";

interface BottomNavigationProps {
  currentPage: string;
}

export default function BottomNavigation({ currentPage }: BottomNavigationProps) {
  const [, setLocation] = useLocation();

  const navItems = [
    {
      id: "chat",
      label: "Fudio",
      icon: "fas fa-comment-dots",
      path: "/",
    },
    {
      id: "collections",
      label: "Colecciones",
      icon: "fas fa-folder-open",
      path: "/collections",
    },
    {
      id: "shopping-list",
      label: "Lista",
      icon: "fas fa-shopping-list",
      path: "/shopping-list",
    },
    {
      id: "profile",
      label: "Perfil",
      icon: "fas fa-user",
      path: "/profile",
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm border-t border-border/30 z-50">
      <div className="max-w-md mx-auto px-2 py-1">
        <div className="flex items-center justify-around">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setLocation(item.path)}
              className={`relative flex flex-col items-center space-y-0.5 transition-all duration-200 p-1.5 rounded-lg ${
                currentPage === item.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`nav-${item.id}`}
            >
              {/* Active indicator - muy sutil */}
              {currentPage === item.id && (
                <div className="absolute -top-0.5 w-3 h-0.5 bg-primary rounded-full"></div>
              )}
              
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all duration-200 ${
                currentPage === item.id 
                  ? "bg-primary/5" 
                  : "hover:bg-muted/30"
              }`}>
                <i className={`${item.icon} text-sm`}></i>
              </div>
              
              <span className={`text-xs transition-all duration-200 ${
                currentPage === item.id ? "text-primary font-medium" : "font-normal"
              }`}>
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
