import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Trophy, Calendar, Award, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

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

interface ChallengeCardProps {
  userChallenge: UserChallenge;
  onStart: (challengeId: string) => void;
  isStarting?: boolean;
}

const getChallengeIcon = (type: string) => {
  switch (type) {
    case 'cook_recipes':
      return '👨‍🍳';
    case 'try_new':
      return '✨';
    case 'consecutive_days':
      return '🔥';
    case 'use_ingredients':
      return '🥬';
    case 'save_recipes':
      return '❤️';
    default:
      return '🎯';
  }
};

const getChallengeTypeLabel = (type: string) => {
  switch (type) {
    case 'cook_recipes':
      return 'Cocinar Recetas';
    case 'try_new':
      return 'Probar Nuevas';
    case 'consecutive_days':
      return 'Días Consecutivos';
    case 'use_ingredients':
      return 'Usar Ingredientes';
    case 'save_recipes':
      return 'Guardar Recetas';
    default:
      return 'Desafío';
  }
};

export default function ChallengeCard({ userChallenge, onStart, isStarting }: ChallengeCardProps) {
  const { challenge, currentProgress, isCompleted, startedAt, completedAt } = userChallenge;
  const progressPercentage = Math.min((currentProgress / challenge.targetValue) * 100, 100);
  const hasStarted = !!startedAt;

  const endDate = new Date(challenge.endDate);
  const now = new Date();
  const daysLeft = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const isExpired = daysLeft < 0;

  return (
    <Card className={`relative overflow-hidden ${isCompleted ? 'border-green-500 bg-green-50/50 dark:bg-green-950/20' : ''} ${isExpired ? 'opacity-60' : ''}`}>
      {isCompleted && (
        <div className="absolute top-2 right-2">
          <div className="bg-green-500 text-white rounded-full p-1">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      )}

      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="text-4xl">{getChallengeIcon(challenge.type)}</div>
          <div className="flex-1">
            <CardTitle className="text-lg">{challenge.title}</CardTitle>
            <CardDescription className="text-xs mt-1">
              {getChallengeTypeLabel(challenge.type)}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {challenge.description}
        </p>

        {hasStarted && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progreso</span>
              <span className="font-semibold">
                {currentProgress} / {challenge.targetValue}
              </span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>
        )}

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            <span>
              {isExpired ? 'Expirado' : `${daysLeft} día${daysLeft !== 1 ? 's' : ''} restante${daysLeft !== 1 ? 's' : ''}`}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Trophy className="w-3 h-3" />
            <span>{challenge.rewardPoints} puntos</span>
          </div>
        </div>

        {challenge.rewardBadge && (
          <div className="flex items-center gap-2 p-2 bg-amber-50 dark:bg-amber-950/20 rounded-md border border-amber-200 dark:border-amber-800">
            <Award className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              {challenge.rewardBadge}
            </span>
          </div>
        )}
      </CardContent>

      {!isCompleted && !isExpired && (
        <CardFooter>
          {!hasStarted ? (
            <Button
              onClick={() => onStart(challenge.id)}
              disabled={isStarting}
              className="w-full"
            >
              {isStarting ? 'Iniciando...' : 'Aceptar Desafío'}
            </Button>
          ) : (
            <div className="w-full text-center text-sm text-muted-foreground">
              ¡Sigue así! 💪
            </div>
          )}
        </CardFooter>
      )}

      {isCompleted && (
        <CardFooter>
          <div className="w-full text-center">
            <p className="text-sm font-medium text-green-600 dark:text-green-400">
              ¡Desafío completado! 🎉
            </p>
            {completedAt && (
              <p className="text-xs text-muted-foreground mt-1">
                Completado el {format(new Date(completedAt), "d 'de' MMMM", { locale: es })}
              </p>
            )}
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

