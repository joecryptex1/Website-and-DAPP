interface CircularProgressProps {
  progress: number;
}

export const CircularProgress = ({ progress }: CircularProgressProps) => {
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const isComplete = progress >= 100;
  const innerRadius = isComplete ? 13 : 3.5;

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
        <circle
          cx="16"
          cy="16"
          r={radius}
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="text-purple-deep"
        />
        <circle
          cx="16"
          cy="16"
          r={innerRadius}
          fill="currentColor"
          className={`text-purple-deep ${isComplete ? "transition-all duration-500 ease-out" : ""}`}
        />
      </svg>
    </div>
  );
};

export default CircularProgress;
