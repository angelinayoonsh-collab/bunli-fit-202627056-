import { HousingType, RecyclingBin } from '../types';

export interface KoreanDistrict {
  fullName: string;
  city: string;
  gu: string;
  dong: string;
  lat: number;
  lon: number;
}

export const KOREAN_DISTRICTS: KoreanDistrict[] = [
  { fullName: '인천 미추홀구 용현동', city: '인천광역시', gu: '미추홀구', dong: '용현동', lat: 37.4508, lon: 126.6572 },
  { fullName: '인천 미추홀구 주안동', city: '인천광역시', gu: '미추홀구', dong: '주안동', lat: 37.4649, lon: 126.6805 },
  { fullName: '인천 미추홀구 학익동', city: '인천광역시', gu: '미추홀구', dong: '학익동', lat: 37.4422, lon: 126.6665 },
  { fullName: '인천 연수구 송도동', city: '인천광역시', gu: '연수구', dong: '송도동', lat: 37.3925, lon: 126.6401 },
  { fullName: '인천 서구 청라동', city: '인천광역시', gu: '서구', dong: '청라동', lat: 37.5336, lon: 126.6525 },
  { fullName: '인천 남동구 구월동', city: '인천광역시', gu: '남동구', dong: '구월동', lat: 37.4495, lon: 126.7054 },
  { fullName: '인천 부평구 부평동', city: '인천광역시', gu: '부평구', dong: '부평동', lat: 37.4896, lon: 126.7235 },
  { fullName: '서울 마포구 연남동', city: '서울특별시', gu: '마포구', dong: '연남동', lat: 37.5623, lon: 126.9255 },
  { fullName: '서울 마포구 서교동', city: '서울특별시', gu: '마포구', dong: '서교동', lat: 37.5553, lon: 126.9195 },
  { fullName: '서울 성동구 성수동', city: '서울특별시', gu: '성동구', dong: '성수동', lat: 37.5445, lon: 127.0557 },
  { fullName: '서울 강남구 역삼동', city: '서울특별시', gu: '강남구', dong: '역삼동', lat: 37.5007, lon: 127.0365 },
  { fullName: '서울 강남구 삼성동', city: '서울특별시', gu: '강남구', dong: '삼성동', lat: 37.514, lon: 127.0565 },
  { fullName: '서울 서초구 반포동', city: '서울특별시', gu: '서초구', dong: '반포동', lat: 37.5045, lon: 127.0049 },
  { fullName: '서울 송파구 잠실동', city: '서울특별시', gu: '송파구', dong: '잠실동', lat: 37.5133, lon: 127.0885 },
  { fullName: '서울 관악구 신림동', city: '서울특별시', gu: '관악구', dong: '신림동', lat: 37.4842, lon: 126.9296 },
  { fullName: '서울 동작구 상도동', city: '서울특별시', gu: '동작구', dong: '상도동', lat: 37.503, lon: 126.9478 },
  { fullName: '서울 용산구 한남동', city: '서울특별시', gu: '용산구', dong: '한남동', lat: 37.5349, lon: 127.0021 },
  { fullName: '서울 종로구 혜화동', city: '서울특별시', gu: '종로구', dong: '혜화동', lat: 37.5863, lon: 127.0017 },
  { fullName: '서울 영등포구 여의도동', city: '서울특별시', gu: '영등포구', dong: '여의도동', lat: 37.5219, lon: 126.9245 },
  { fullName: '서울 강서구 마곡동', city: '서울특별시', gu: '강서구', dong: '마곡동', lat: 37.5668, lon: 126.8271 },
  { fullName: '서울 노원구 상계동', city: '서울특별시', gu: '노원구', dong: '상계동', lat: 37.6542, lon: 127.0685 },
  { fullName: '경기 성남시 분당구 서현동', city: '경기도', gu: '분당구', dong: '서현동', lat: 37.3851, lon: 127.1235 },
  { fullName: '경기 성남시 분당구 판교동', city: '경기도', gu: '분당구', dong: '판교동', lat: 37.3948, lon: 127.0956 },
  { fullName: '경기 수원시 영통구 매탄동', city: '경기도', gu: '영통구', dong: '매탄동', lat: 37.2623, lon: 127.0439 },
  { fullName: '경기 용인시 수지구 풍덕천동', city: '경기도', gu: '수지구', dong: '풍덕천동', lat: 37.322, lon: 127.0975 },
  { fullName: '경기 고양시 일산동구 장항동', city: '경기도', gu: '일산동구', dong: '장항동', lat: 37.6584, lon: 126.7712 },
  { fullName: '경기 부천시 원미구 중동', city: '경기도', gu: '원미구', dong: '중동', lat: 37.5023, lon: 126.7647 },
  { fullName: '경기 안양시 동안구 평촌동', city: '경기도', gu: '동안구', dong: '평촌동', lat: 37.3924, lon: 126.9636 },
  { fullName: '경기 화성시 동탄면', city: '경기도', gu: '화성시', dong: '동탄동', lat: 37.2003, lon: 127.0764 },
  { fullName: '부산 해운대구 우동', city: '부산광역시', gu: '해운대구', dong: '우동', lat: 35.1631, lon: 129.1635 },
  { fullName: '부산 수영구 광안동', city: '부산광역시', gu: '수영구', dong: '광안동', lat: 35.1532, lon: 129.1186 },
  { fullName: '부산 부산진구 전포동', city: '부산광역시', gu: '부산진구', dong: '전포동', lat: 35.1558, lon: 129.0642 },
  { fullName: '대구 수성구 범어동', city: '대구광역시', gu: '수성구', dong: '범어동', lat: 35.8581, lon: 128.6263 },
  { fullName: '대구 중구 동성로', city: '대구광역시', gu: '중구', dong: '동성로', lat: 35.8693, lon: 128.5955 },
  { fullName: '대전 서구 둔산동', city: '대전광역시', gu: '서구', dong: '둔산동', lat: 36.3519, lon: 127.3863 },
  { fullName: '대전 유성구 봉명동', city: '대전광역시', gu: '유성구', dong: '봉명동', lat: 36.3575, lon: 127.3435 },
  { fullName: '광주 서구 치평동', city: '광주광역시', gu: '서구', dong: '치평동', lat: 35.1526, lon: 126.8495 },
  { fullName: '울산 남구 삼산동', city: '울산광역시', gu: '남구', dong: '삼산동', lat: 35.5396, lon: 129.3383 },
  { fullName: '세종특별자치시 보람동', city: '세종특별자치시', gu: '세종시', dong: '보람동', lat: 36.4799, lon: 127.289 },
  { fullName: '강원 춘천시 퇴계동', city: '강원특별자치도', gu: '춘천시', dong: '퇴계동', lat: 37.8619, lon: 127.7285 },
  { fullName: '충북 청주시 흥덕구 복대동', city: '충청북도', gu: '흥덕구', dong: '복대동', lat: 36.6345, lon: 127.4368 },
  { fullName: '충남 천안시 서북구 불당동', city: '충청남도', gu: '서북구', dong: '불당동', lat: 36.8091, lon: 127.1072 },
  { fullName: '전북 전주시 완산구 효자동', city: '전북특별자치도', gu: '완산구', dong: '효자동', lat: 35.8124, lon: 127.1105 },
  { fullName: '경북 포항시 남구 효자동', city: '경상북도', gu: '포항시 남구', dong: '효자동', lat: 36.0124, lon: 129.3316 },
  { fullName: '경남 창원시 성산구 상남동', city: '경상남도', gu: '성산구', dong: '상남동', lat: 35.2219, lon: 128.6836 },
  { fullName: '제주특별자치시 연동', city: '제주특별자치도', gu: '제주시', dong: '연동', lat: 33.489, lon: 126.4983 },
  { fullName: '제주 서귀포시 중문동', city: '제주특별자치도', gu: '서귀포시', dong: '중문동', lat: 33.2535, lon: 126.4257 },
];

export function buildBinsForLocation(dong: string, lat: number, lon: number): RecyclingBin[] {
  return [
    {
      id: 'bin-1',
      name: `${dong} 행정복지센터 스마트 수거함`,
      types: ['폐건전지·형광등', '소형가전'],
      lat: lat + 0.0014,
      lon: lon + 0.0018,
      distanceMeters: 210,
      walkMinutes: 3,
      warningText: '폐건전지·보조배터리를 일반 종량제 봉투에 버리면 화재 위험 및 과태료 10만 원 부과 대상입니다.',
    },
    {
      id: 'bin-2',
      name: `${dong} 공영주차장 앞 의류·소형가전 함`,
      types: ['의류수거함', '소형가전', '투명페트병'],
      lat: lat - 0.0016,
      lon: lon + 0.0021,
      distanceMeters: 340,
      walkMinutes: 5,
      warningText: '의류수거함에는 젖은 옷이나 솜이불을 넣지 마세요. 100L 대형 종량제 또는 대형폐기물 대상입니다.',
    },
    {
      id: 'bin-3',
      name: `${dong} 주민쉼터 투명페트병 무인회수기`,
      types: ['투명페트병', '폐건전지·형광등'],
      lat: lat + 0.0022,
      lon: lon - 0.0015,
      distanceMeters: 420,
      walkMinutes: 6,
      warningText: '라벨을 제거하고 내부를 헹군 투명 음료·생수 페트병만 투입 시 개당 10P가 적립됩니다.',
    },
    {
      id: 'bin-4',
      name: `${dong} 큰길 사거리 형광등·폐건전지 전용함`,
      types: ['폐건전지·형광등'],
      lat: lat - 0.0019,
      lon: lon - 0.0019,
      distanceMeters: 480,
      walkMinutes: 7,
      warningText: '깨진 형광등은 수은 노출 위험이 있으므로 신문지로 감싸 일반 종량제 봉투에 배출해야 합니다.',
    },
  ];
}

export interface DayDisposalRule {
  dotColor: 'emerald' | 'amber' | 'blue';
  title: string;
  desc: string;
}

export function getDisposalRuleForDayOfWeek(dayOfWeek: number, housingType: HousingType): DayDisposalRule {
  const isApt = housingType === '아파트 · 오피스텔';
  const timePrefix = isApt ? '단지 내 분리수거장 상시 배출 (수거일 20:00~)' : '배출 시간 20:00~24:00';
  switch (dayOfWeek) {
    case 4: // 목
      return {
        dotColor: 'emerald',
        title: '목요일: 투명페트병 · 플라스틱',
        desc: `${timePrefix} · 라벨 제거 및 압착 후 전용 수거함에 배출하세요.`,
      };
    case 2: // 화
    case 5: // 금
      return {
        dotColor: 'amber',
        title: `${dayOfWeek === 2 ? '화요일' : '금요일'}: 종이류 · 비닐류 · 박스`,
        desc: `${timePrefix} · 테이프·송장 스티커를 제거한 뒤 펼쳐서 배출하세요.`,
      };
    case 3: // 수
    case 6: // 토
      return {
        dotColor: 'emerald',
        title: `${dayOfWeek === 3 ? '수요일' : '토요일'}: 캔 · 유리병 · 재활용`,
        desc: `${timePrefix} · 내용물을 비우고 물로 헹궈 재질별로 배출하세요.`,
      };
    default: // 일, 월
      return {
        dotColor: 'blue',
        title: `${dayOfWeek === 0 ? '일요일' : '월요일'}: 일반 종량제 · 음식물`,
        desc: `${timePrefix} · 음식물 물기를 꽉 짠 뒤 전용 봉투/수거함에 배출하세요.`,
      };
  }
}

export interface QuizItem {
  id: string;
  chipLabel: string;
  question: string;
  correctAnswer: 'O' | 'X';
  answerTitle: string;
  explanation: string;
  ruleTag: string;
}

export const QUIZ_ITEMS: QuizItem[] = [
  {
    id: 'coated-paper',
    chipLabel: '코팅된 종이·영수증',
    question: '비닐 코팅된 전단지나 감열지 영수증은 종이류로 분리배출해도 될까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 일반쓰레기(종량제 봉투)로 버려주세요',
    explanation:
      '영수증(감열지)은 화학 약품 처리 때문에, 코팅된 전단지·호일은 물에 풀리지 않아 재활용이 불가능합니다.',
    ruleTag: '올바른 배출: 종량제 봉투 배출 (혼합 시 과태료 10만 원 주의)',
  },
  {
    id: 'oily-container',
    chipLabel: '기름 묻은 배달용기',
    question: '고추기름이나 양념이 남아있는 플라스틱 배달용기는 그대로 플라스틱에 넣어도 될까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 깨끗이 세척한 뒤 배출하고 안 지워지면 일반쓰레기!',
    explanation:
      '세제로 씻어 기름기가 완전히 제거되면 플라스틱으로 배출 가능하지만, 붉은 착색·기름때가 남으면 재활용이 불가합니다.',
    ruleTag: '올바른 배출: 세척 후 플라스틱 / 오염 잔존 시 종량제 봉투',
  },
  {
    id: 'small-appliance',
    chipLabel: '소형가전·보조배터리',
    question: '고장 난 보조배터리나 미니 선풍기를 일반 플라스틱 수거함에 버려도 될까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 반드시 전용 수거함에 배출해야 해요',
    explanation:
      '리튬이온 배터리가 내장된 소형가전은 수거 차량 압축 시 화재·폭발 위험이 매우 높습니다.',
    ruleTag: '올바른 배출: 주민센터·아파트 폐건전지·소형가전 전용 수거함',
  },
  {
    id: 'broken-glass',
    chipLabel: '깨진 유리병·거울',
    question: '깨진 유리컵이나 손거울 조각은 유리병 재활용 수거함에 버려도 될까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 재활용이 안 되므로 감싸서 일반쓰레기로 버려야 해요',
    explanation:
      '거울·내열유리·깨진 유리는 재활용 용해 온도가 다르고 선별 작업자가 다칠 위험이 커서 재활용할 수 없습니다.',
    ruleTag: '올바른 배출: 신문지·박스로 여러 겹 감싸 종량제 봉투 또는 불연성 마대',
  },
  {
    id: 'ptp-blister',
    chipLabel: '알약 포장재(PTP)',
    question: '은박지와 플라스틱이 붙어 있는 알약 포장재(PTP)는 플라스틱이나 캔으로 배출할까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 복합재질이므로 일반쓰레기로 배출해 주세요',
    explanation:
      '알루미늄 호일과 플라스틱이 강하게 압착된 복합재질은 분리가 불가능해 재활용 선별 공정에서 폐기됩니다.',
    ruleTag: '올바른 배출: 알약 제거 후 포장재는 종량제 봉투 / 남은 약은 약국 폐의약품함',
  },
  {
    id: 'ice-pack',
    chipLabel: '택배 아이스팩(젤/물)',
    question: '젤 형태의 택배 아이스팩 내용물을 싱크대 하수구에 흘려보내도 될까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 젤 아이스팩은 자르지 말고 통째로 일반쓰레기로!',
    explanation:
      '젤 아이스팩의 고흡수성 수지는 미세플라스틱 일종으로 하수구를 막고 수질을 오염시킵니다.',
    ruleTag: '올바른 배출: 젤형은 통째로 종량제 봉투(또는 전용함) / 물 100%형만 물 버리고 비닐류',
  },
  {
    id: 'toothbrush-razor',
    chipLabel: '칫솔·면도기',
    question: '플라스틱 손잡이가 달린 칫솔이나 일회용 면도기는 플라스틱으로 분리배출할까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 복합재질 생활용품은 일반쓰레기로 버려주세요',
    explanation:
      '칫솔모(나일론)·고무 그립·금속 면도날 등 서로 다른 재질이 결합되어 있어 단일 플라스틱 재활용이 불가능합니다.',
    ruleTag: '올바른 배출: 날카로운 면도날은 감싸서 종량제 봉투 배출',
  },
  {
    id: 'pringles-can',
    chipLabel: '프링글스 통(복합재질)',
    question: '종이로 보이는 과자 원통(프링글스 통)은 통째로 종이류에 버려도 될까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 뚜껑만 플라스틱, 원통 본체는 일반쓰레기예요',
    explanation:
      '겉면은 종이지만 내부에 은박 코팅과 바닥 철판이 결합된 복합재질이라 종이 재활용 공정을 방해합니다.',
    ruleTag: '올바른 배출: 투명 플라스틱 뚜껑만 플라스틱류 / 원통은 종량제 봉투',
  },
  {
    id: 'chicken-bones',
    chipLabel: '치킨 뼈·달걀 껍데기',
    question: '치킨을 먹고 남은 닭 뼈와 달걀 껍데기는 음식물쓰레기 봉투에 버려야 할까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 딱딱한 뼈와 껍데기는 일반쓰레기(종량제 봉투)예요',
    explanation:
      '닭 뼈·돼지 뼈·달걀 껍데기·조개껍데기는 사료·퇴비화 분쇄 기계를 고장 내므로 음식물쓰레기가 아닙니다.',
    ruleTag: '올바른 배출: 물기 제거 후 일반 종량제 봉투 배출',
  },
  {
    id: 'butane-can',
    chipLabel: '다 쓴 부탄가스 캔',
    question: '캠핑이나 식사에 쓰고 남은 부탄가스 캔은 가스를 완전히 비우면 캔류로 재활용될까요?',
    correctAnswer: 'O',
    answerTitle: '정답은 O! 실외에서 잔여 가스를 뺀 뒤 캔류로 분리배출해요',
    explanation:
      '통풍이 잘되는 야외에서 노즐을 눌러 가스를 완전히 비우고 구멍을 뚫어 안전하게 캔류로 배출할 수 있습니다.',
    ruleTag: '올바른 배출: 실내 금지! 실외에서 가스 제거·타공 후 캔·고철류 배출',
  },
  {
    id: 'rubber-gloves',
    chipLabel: '고무장갑·슬리퍼',
    question: '찢어진 고무장갑이나 낡은 욕실 슬리퍼는 플라스틱·비닐류로 재활용할 수 있을까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 합성고무·EVA 소재는 일반쓰레기로 버려야 해요',
    explanation:
      '고무장갑(라텍스·PVC)과 슬리퍼(EVA)는 일반 포장재 플라스틱과 성분이 달라 재활용 원료로 쓰이지 못합니다.',
    ruleTag: '올바른 배출: 일반 종량제 봉투 배출 (대형 품목은 규격 봉투)',
  },
  {
    id: 'fruit-foam-net',
    chipLabel: '스티로폼 과일 포장망',
    question: '사과나 배를 감싸는 얇은 스티로폼 과일 포장망은 스티로폼 수거함에 버려야 할까요?',
    correctAnswer: 'X',
    answerTitle: '정답은 X! 발포 포장망은 재활용 불가 일반쓰레기예요',
    explanation:
      '단단한 흰색 스티로폼 박스와 달리 얇고 푹신한 과일 보호망은 부피 대비 원료 회수 가치가 없어 폐기됩니다.',
    ruleTag: '올바른 배출: 비닐·스티로폼류 제외, 종량제 봉투 배출',
  },
  {
    id: 'milk-carton',
    chipLabel: '깨끗이 씻은 우유팩',
    question: '물로 헹궈 말린 우유팩·두유팩은 일반 신문지·박스와 섞지 않고 따로 모아야 할까요?',
    correctAnswer: 'O',
    answerTitle: '정답은 O! 씻어 펼친 뒤 종이팩 전용함에 따로 배출해요',
    explanation:
      '우유팩은 최고급 천연 펄프로 만들어져 일반 폐지와 분리 배출하면 화장지·미용티슈로 재탄생합니다.',
    ruleTag: '올바른 배출: 내용물 세척·건조 후 종이팩 전용 수거함(또는 주민센터 교환)',
  },
  {
    id: 'clear-pet-bottle',
    chipLabel: '투명 생수 페트병',
    question: '라벨을 떼고 찌그러뜨린 투명 생수 페트병은 뚜껑을 닫아 투명페트병 함에 버릴까요?',
    correctAnswer: 'O',
    answerTitle: '정답은 O! 라벨 제거 후 압착해 뚜껑을 닫아 배출해요',
    explanation:
      '압축 후 뚜껑을 닫으면 수거 과정에서 이물질이 들어가지 않고 뚜껑(PP/HDPE)도 선별 공정에서 함께 재활용됩니다.',
    ruleTag: '올바른 배출: 비우기 → 헹구기 → 라벨 제거 → 압착·뚜껑 닫기',
  },
];

