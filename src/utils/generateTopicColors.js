export const PRETTY_COLORS = [
  '#e41a1c', // 밝은 빨강
  '#FFCC4D', // 노랑
  '#377eb8', // 파랑
  '#4daf4a', // 녹색
  '#984ea3', // 보라
  '#ff7f00', // 주황
  '#a65628', // 갈색
  '#f781bf', // 분홍
  '#999999', // 회색
];

export function generateTopicColors(topics) {
  const colorMap = {};
  topics.forEach((topic, index) => {
    colorMap[topic] = PRETTY_COLORS[index] || '#d9d9d9';
  });
  return colorMap;
}
