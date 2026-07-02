import type { Scene, VideoScript } from "../types/index.js";

export function buildDraftHistoricalScript(person: string): VideoScript {
  if (person.trim() === "李白") {
    return buildLiBaiScript();
  }

  const scenes: Scene[] = [
    {
      id: 1,
      title: "开场",
      narration: `今天我们来讲一位历史人物：${person}。如果只用一个标签去理解他，那往往会错过真正精彩的部分。`,
      durationSeconds: 8
    },
    {
      id: 2,
      title: "时代",
      narration: `${person}的一生，从来不是孤立的故事。他所处的时代，正在发生剧烈变化，每个人都被推着向前走。`,
      durationSeconds: 10
    },
    {
      id: 3,
      title: "选择",
      narration: `真正让${person}被记住的，不只是身份和成就，而是在关键时刻，他做出了怎样的选择。`,
      durationSeconds: 10
    },
    {
      id: 4,
      title: "转折",
      narration: `很多历史人物最动人的地方，都藏在转折里。顺境看能力，逆境看底色，${person}也不例外。`,
      durationSeconds: 11
    },
    {
      id: 5,
      title: "影响",
      narration: `当我们今天重新讲起${person}，其实不是为了背几个年份，而是为了看见一个人如何影响一个时代。`,
      durationSeconds: 10
    },
    {
      id: 6,
      title: "收尾",
      narration: `历史没有真正远去。${person}留下的故事，直到今天仍然提醒我们：人的命运，常常写在选择的瞬间。`,
      durationSeconds: 11
    }
  ];

  return {
    person,
    title: `${person}：被时代记住的人`,
    narration: scenes.map((scene) => scene.narration).join("\n"),
    scenes
  };
}

function buildLiBaiScript(): VideoScript {
  const scenes: Scene[] = [
    {
      id: 1,
      title: "李白",
      subtitle: "盛唐最自由的一束月光",
      narration: "今天我们来讲一位历史人物：李白。他不是课本里冷冰冰的诗仙，而是盛唐最自由的一束月光。",
      visualPrompt: "盛唐，明月，诗人背影，长安城",
      durationSeconds: 8,
      layout: "title"
    },
    {
      id: 2,
      title: "少年远游",
      subtitle: "他把人生当成一场远行",
      narration: "李白年轻时就不愿被困在一个地方。他一路远游，看山河，也看人心。",
      visualPrompt: "江水，远山，孤舟，少年诗人",
      durationSeconds: 8,
      layout: "timeline"
    },
    {
      id: 3,
      title: "长安梦",
      subtitle: "他也曾渴望被时代看见",
      narration: "很多人以为李白只爱喝酒写诗。其实他也有理想，也想进入长安，做一番真正的大事。",
      visualPrompt: "长安宫阙，灯火，诗人入城",
      durationSeconds: 10,
      layout: "turning_point"
    },
    {
      id: 4,
      title: "诗与酒",
      subtitle: "他的浪漫不是逃避，而是不低头",
      narration: "可现实并不总按才华安排命运。于是李白把失意写成诗，把孤独倒进酒里。",
      visualPrompt: "酒杯，月影，案上诗卷",
      durationSeconds: 9,
      layout: "quote"
    },
    {
      id: 5,
      title: "真正的李白",
      subtitle: "清醒地痛苦，热烈地活着",
      narration: "李白最打动人的地方，是他明明看见了人生的失落，却依然相信远方、明月和自由。",
      visualPrompt: "月下江面，诗人仰望天空",
      durationSeconds: 10,
      layout: "quote"
    },
    {
      id: 6,
      title: "为什么记住他",
      subtitle: "因为他替我们说出了不甘平凡",
      narration: "所以今天我们读李白，不只是读诗。我们是在读一个人，怎样在不完美的人生里，活出自己的光。",
      visualPrompt: "诗卷展开，月光照亮文字",
      durationSeconds: 11,
      layout: "title"
    }
  ];

  return {
    person: "李白",
    title: "李白：盛唐最自由的一束月光",
    hook: "今天我们来讲一位历史人物：李白。",
    narration: scenes.map((scene) => scene.narration).join("\n"),
    scenes
  };
}
