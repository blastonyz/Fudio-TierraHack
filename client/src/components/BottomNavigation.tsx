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
    <nav className="fixed bottom-0 left-0 right-0 glass-card border-t-0 z-50">
      <div className="max-w-md mx-auto px-4 py-2">
        <div className="flex items-center justify-around">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setLocation(item.path)}
              className={`relative flex flex-col items-center space-y-1 transition-all duration-300 p-2 rounded-xl ${
                currentPage === item.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`nav-${item.id}`}
            >
              {/* Active indicator */}
              {currentPage === item.id && (
                <div className="absolute -top-1 w-5 h-1 food-gradient rounded-full animate-slide-up"></div>
              )}
              
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-300 ${
                currentPage === item.id 
                  ? "bg-primary/10" 
                  : "hover:bg-muted/50"
              }`}>
                <i className={`${item.icon} text-base`}></i>
              </div>
              
              <span className={`text-xs font-medium transition-all duration-300 ${
                currentPage === item.id ? "text-primary font-semibold" : ""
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
