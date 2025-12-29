interface CircularProgressProps {
  progress?: number;
  animated?: boolean;
}

export const CircularProgress = ({ progress = 0, animated = false }: CircularProgressProps) => {
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const isComplete = progress >= 100;
  const innerRadius = isComplete ? 13 : 5;

  const animatedArcLength = circumference * 0.3;

  return (
    <div className="relative h-8 w-8 flex items-center justify-center">
      <svg className="absolute transform -rotate-90" width="32" height="32">
        <circle
          cx="16"
          cy="16"
          r={radius}
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          className="text-gray-200 dark:text-gray-700"
        />

        {!animated && !isComplete && (
          <circle
            cx="16"
            cy="16"
            r={radius}
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="text-purple-deep transition-all duration-300 ease-out"
          />
        )}

        <circle
          cx="16"
          cy="16"
          r={innerRadius}
          fill="currentColor"
          className={`text-purple-deep ${isComplete ? "transition-all duration-500 ease-out" : ""}`}
        />
      </svg>

      {animated && !isComplete && (
        <svg className="absolute animate-spin-progress" width="32" height="32" style={{ transform: "rotate(-90deg)" }}>
          <circle
            cx="16"
            cy="16"
            r={radius}
            stroke="currentColor"
            strokeWidth="2.5"
            fill="none"
            strokeDasharray={`${animatedArcLength} ${circumference - animatedArcLength}`}
            strokeLinecap="round"
            className="text-purple-deep"
          />
        </svg>
      )}
    </div>
  );
};

export default CircularProgress;
