import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import BottomNavigation from "@/components/BottomNavigation";
import ChallengeCard from "@/components/ChallengeCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Target, CheckCircle2, Wallet } from "lucide-react";

interface Challenge {
  id: string;
  title: string;
  description: string;
  type: string;
  targetValue: number;
  rewardPoints: number;
  rewardBadge: string | null;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

interface UserChallenge {
  challenge: Challenge;
  currentProgress: number;
  isCompleted: boolean;
  startedAt: string | null;
  completedAt: string | null;
}

export default function ChallengesPage() {
  const { isAuthenticated, isLoading: authLoading, connectWallet } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("active");

  // Fetch user challenges
  const { data: userChallenges = [], isLoading, refetch } = useQuery<UserChallenge[]>({
    queryKey: ["/api/challenges/user"],
    enabled: isAuthenticated,
  });

  // Start challenge mutation
  const startChallengeMutation = useMutation({
    mutationFn: async (challengeId: string) => {
      const res = await apiRequest("POST", `/api/challenges/${challengeId}/start`);
      return await res.json();
    },
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/challenges/user"] });
      toast({
        title: "¡Desafío aceptado! 🎯",
        description: "Tu progreso se actualizará automáticamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo iniciar el desafío",
        variant: "destructive",
      });
    },
  });

  const handleWalletConnect = async () => {
    const result = await connectWallet();
    if (result.address) {
      toast({
        title: "Wallet conectada",
        description: "Ahora puedes participar en desafíos",
      });
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen max-w-md mx-auto bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen max-w-md mx-auto bg-background">
        <div className="flex flex-col items-center justify-center min-h-screen p-6">
          <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center mb-6">
            <Trophy className="w-10 h-10 text-white" />
          </div>
          
          <h1 className="text-2xl font-bold text-center mb-3">
            Desafíos Semanales
          </h1>
          
          <p className="text-center text-muted-foreground mb-8">
            Conecta tu wallet para participar en desafíos y ganar recompensas
          </p>

          <Button
            onClick={handleWalletConnect}
            className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
          >
            <Wallet className="w-4 h-4 mr-2" />
            Conectar Wallet
          </Button>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  const activeChallenges = userChallenges.filter(
    (uc) => !uc.isCompleted && uc.challenge.isActive
  );
  const completedChallenges = userChallenges.filter((uc) => uc.isCompleted);

  const totalPoints = completedChallenges.reduce(
    (sum, uc) => sum + uc.challenge.rewardPoints,
    0
  );

  return (
    <div className="min-h-screen max-w-md mx-auto bg-background pb-20">
      {/* Header */}
      <div className="bg-gradient-to-br from-orange-500 to-red-500 text-white p-6 rounded-b-3xl">
        <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
          <Trophy className="w-6 h-6" />
          Desafíos Semanales
        </h1>
        <p className="text-white/90 text-sm">
          Completa desafíos y gana recompensas
        </p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3 text-center">
            <div className="flex items-center justify-center mb-1">
              <Target className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold">{activeChallenges.length}</p>
            <p className="text-xs text-white/80">Activos</p>
          </div>
          
          <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3 text-center">
            <div className="flex items-center justify-center mb-1">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold">{completedChallenges.length}</p>
            <p className="text-xs text-white/80">Completados</p>
          </div>
          
          <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3 text-center">
            <div className="flex items-center justify-center mb-1">
              <Trophy className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold">{totalPoints}</p>
            <p className="text-xs text-white/80">Puntos</p>
          </div>
        </div>
      </div>

      {/* Challenges List */}
      <div className="p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="active">
              Activos ({activeChallenges.length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completados ({completedChallenges.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              </div>
            ) : activeChallenges.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No hay desafíos activos disponibles</p>
                <p className="text-sm mt-2">¡Vuelve pronto para nuevos desafíos!</p>
              </div>
            ) : (
              activeChallenges.map((userChallenge) => (
                <ChallengeCard
                  key={userChallenge.challenge.id}
                  userChallenge={userChallenge}
                  onStart={startChallengeMutation.mutate}
                  isStarting={startChallengeMutation.isPending}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedChallenges.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Aún no has completado ningún desafío</p>
                <p className="text-sm mt-2">¡Empieza uno ahora!</p>
              </div>
            ) : (
              completedChallenges.map((userChallenge) => (
                <ChallengeCard
                  key={userChallenge.challenge.id}
                  userChallenge={userChallenge}
                  onStart={startChallengeMutation.mutate}
                  isStarting={startChallengeMutation.isPending}
                />
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>

      <BottomNavigation />
    </div>
  );
}

