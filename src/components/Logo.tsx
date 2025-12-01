import { useMemo } from "react";

const Logo = () => {
  // Generate consistent random colors based on a seed
  const colors = useMemo(() => {
    const hues = [
      Math.floor(Math.random() * 360),
      Math.floor(Math.random() * 360),
    ];
    return {
      square: `hsl(${hues[0]}, 70%, 60%)`,
      circle: `hsl(${hues[1]}, 70%, 60%)`,
    };
  }, []);

  return (
    <div
      className="w-full h-full rounded-md flex items-center justify-center"
      style={{ backgroundColor: colors.square }}
    >
      <div
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: colors.circle }}
      />
    </div>
  );
};

export default Logo;
