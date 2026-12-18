const CARD_WIDTH = 600;
const CARD_HEIGHT = 800;
const IDCardSkeleton = () => (
  <div
    className="relative rounded-lg shadow border animate-pulse bg-gray-200"
    style={{
      width: `${CARD_WIDTH}px`,
      height: `${CARD_HEIGHT}px`,
    }}
  >
    <div className="h-full w-full bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200" />
  </div>
);

export default IDCardSkeleton;
