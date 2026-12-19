// Server-only fictional snapshots. Never replay setup actions on navigation.
export default {
  cafe: {
    ports: [],
    name: 'Mina',
    bio: '街歩きと、小さな喫茶店。',
    posts: [
      {
        type: 'free',
        tags: [],
        id: '7449dd6d-5cab-43d7-b397-73a4e0d5bcca',
        kind: '体験',
        text: 'カフェで作業するとき、静かな席を予約できたらいいな。',
        parent: null,
        shared: false,
        evidence: '静か',
        intent: '静かな環境がほしい',
      },
      {
        type: 'free',
        tags: [],
        id: 'ff95ba18-41ee-4489-8360-59d543e1b769',
        kind: 'レビュー',
        text: '折りたたみ傘を試した。もう少し軽いと毎日持っていけそう。',
        parent: null,
        shared: false,
        evidence: '軽い',
        intent: '持ち運びを楽にしたい',
      },
    ],
    request: {
      id: 'ad60218a-73c7-4fdd-9c80-afdf5022b8de',
      status: 'open',
      answers: [
        {
          id: '163851aa-1f67-4bfb-a855-9e665dd44842',
          name: 'ナギ',
          data: {
            posts: [
              {
                id: 'ad60218a-73c7-4fdd-9c80-afdf5022b8de/163851aa-1f67-4bfb-a855-9e665dd44842',
                shared: true,
                text: '架空店「月のしおり」。東口から徒歩3分。朝8時台の奥の読書席がおすすめです。',
              },
            ],
            offer: {
              postId:
                'ad60218a-73c7-4fdd-9c80-afdf5022b8de/163851aa-1f67-4bfb-a855-9e665dd44842',
              revision: 1,
              fields: {
                text: '架空店「月のしおり」。東口から徒歩3分。朝8時台の奥の読書席がおすすめです。',
              },
              price: 20,
              preview: '駅の東側、朝8時から。読書用の一人席があります。',
              status: 'approved',
              approval:
                'd5ce8d7d956c9ebcfc353387a1425199d3d232b5f11c2c9ce9da1964957c15a5',
            },
          },
        },
        {
          id: '6d10e2b8-79ab-4408-a360-827e7fd1c4f2',
          name: 'ソラ',
          data: {
            posts: [
              {
                id: 'ad60218a-73c7-4fdd-9c80-afdf5022b8de/6d10e2b8-79ab-4408-a360-827e7fd1c4f2',
                shared: true,
                text: '架空店「雲の庭」。西口から徒歩5分。朝9時の開店直後は中庭側の席が静かです。',
              },
            ],
            offer: {
              postId:
                'ad60218a-73c7-4fdd-9c80-afdf5022b8de/6d10e2b8-79ab-4408-a360-827e7fd1c4f2',
              revision: 1,
              fields: {
                text: '架空店「雲の庭」。西口から徒歩5分。朝9時の開店直後は中庭側の席が静かです。',
              },
              price: 30,
              preview: '西側の公園沿い。朝9時から中庭に面した席が使えます。',
              status: 'approved',
              approval:
                'b4212010d267628e3e5cca239f197f9f72cd64d0167616af6223fc03dfd5db4c',
            },
          },
        },
      ],
    },
  },
  buyer: {
    ports: [],
    name: 'Mina',
    bio: '街歩きと、小さな喫茶店。',
    posts: [
      {
        type: 'free',
        tags: [],
        id: '75768a00-0da5-47c9-a3c4-5283d0fb8c50',
        kind: '体験',
        text: 'カフェで作業するとき、静かな席を予約できたらいいな。',
        parent: null,
        shared: true,
        evidence: '静か',
        intent: '静かな環境がほしい',
      },
      {
        type: 'free',
        tags: [],
        id: 'f1cd6060-06dd-434a-aea3-f8dbf4d21055',
        kind: 'レビュー',
        text: '折りたたみ傘を試した。もう少し軽いと毎日持っていけそう。',
        parent: null,
        shared: false,
        evidence: '軽い',
        intent: '持ち運びを楽にしたい',
      },
    ],
    offer: {
      postId: '75768a00-0da5-47c9-a3c4-5283d0fb8c50',
      revision: 1,
      fields: {
        text: 'カフェで作業するとき、静かな席を予約できたらいいな。 奥の一人席なら集中できました。',
        intent: '静かな環境がほしい',
      },
      price: 120,
      preview: 'カフェで静かに作業できる席のニーズ',
      status: 'offered',
    },
  },
  seller: {
    ports: [],
    name: 'Mina',
    bio: '街歩きと、小さな喫茶店。',
    posts: [
      {
        type: 'free',
        tags: [],
        id: '75768a00-0da5-47c9-a3c4-5283d0fb8c50',
        kind: '体験',
        text: 'カフェで作業するとき、静かな席を予約できたらいいな。',
        parent: null,
        shared: true,
        evidence: '静か',
        intent: '静かな環境がほしい',
      },
      {
        type: 'free',
        tags: [],
        id: 'f1cd6060-06dd-434a-aea3-f8dbf4d21055',
        kind: 'レビュー',
        text: '折りたたみ傘を試した。もう少し軽いと毎日持っていけそう。',
        parent: null,
        shared: false,
        evidence: '軽い',
        intent: '持ち運びを楽にしたい',
      },
    ],
    offer: {
      postId: '75768a00-0da5-47c9-a3c4-5283d0fb8c50',
      revision: 2,
      previous: {
        keys: ['text', 'intent'],
        price: 120,
      },
      fields: {
        text: 'カフェで作業するとき、静かな席を予約できたらいいな。 奥の一人席なら集中できました。',
      },
      price: 90,
      preview: 'カフェで静かに作業できる席のニーズ',
      status: 'countered',
    },
  },
  ports: {
    ports: ['地域の工芸'],
    name: 'Yui',
    bio: '街歩きと、小さな喫茶店。',
    posts: [
      {
        type: 'free',
        tags: [],
        id: '55d884ae-10c4-4461-bb00-a5fea418e4c8',
        kind: '投稿',
        text: '架空の工芸書を交換したいです。',
        parent: null,
        shared: true,
        evidence: '架空の工芸書を交換したい',
        intent: '要確認・意図を入力してください',
      },
    ],
    offer: {
      postId: '55d884ae-10c4-4461-bb00-a5fea418e4c8',
      revision: 1,
      fields: {},
      exchange: {
        give: '架空本「手しごと」1冊',
        receive: '架空本「色の図鑑」1冊',
      },
      preview: '工芸書を交換します',
      status: 'offered',
    },
  },
}
