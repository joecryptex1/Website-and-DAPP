// Auto-generated from compiled contract: Settler.sol
export const SettlerABI = [
  {
    type: "constructor",
    inputs: [
      {
        name: "_ADMIN",
        type: "address",
        internalType: "address",
      },
      {
        name: "_GUARDIAN",
        type: "address",
        internalType: "address",
      },
      {
        name: "_TOKEN",
        type: "address",
        internalType: "contract Crypto40",
      },
      {
        name: "_TOKEN_PRICE_ORACLE",
        type: "address",
        internalType: "contract AggregatorV3Interface",
      },
      {
        name: "_PROOF_OF_RESERVES_ORACLE",
        type: "address",
        internalType: "contract AggregatorV3Interface",
      },
      {
        name: "_openDeadlineConfig",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "_fillDeadlineConfig",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "_deviation",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "GUARDIAN",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "PROOF_OF_RESERVES_ORACLE",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "contract AggregatorV3Interface",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "TOKEN",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "contract Crypto40",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "TOKEN_PRICE_ORACLE",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "contract AggregatorV3Interface",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "addInstitution",
    inputs: [
      {
        name: "_institution",
        type: "address",
        internalType: "address",
      },
      {
        name: "_custody",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "allowedInstitutions",
    inputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "allowedMarketMakers",
    inputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "calculateCrypto40Amount",
    inputs: [
      {
        name: "_inputToken",
        type: "address",
        internalType: "address",
      },
      {
        name: "_amount",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "cancelOrder",
    inputs: [
      {
        name: "_orderId",
        type: "int256",
        internalType: "int256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "cancelledOrders",
    inputs: [
      {
        name: "orderId",
        type: "int256",
        internalType: "int256",
      },
    ],
    outputs: [
      {
        name: "orderId",
        type: "int256",
        internalType: "int256",
      },
      {
        name: "minReceived",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "nonce",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "user",
        type: "address",
        internalType: "address",
      },
      {
        name: "inputToken",
        type: "address",
        internalType: "address",
      },
      {
        name: "deposit",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "openDeadline",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "fillDeadline",
        type: "uint32",
        internalType: "uint32",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "createOrder",
    inputs: [
      {
        name: "_inputToken",
        type: "address",
        internalType: "address",
      },
      {
        name: "_amount",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "currentOrderId",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "int256",
        internalType: "int256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "deviation",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "fillDeadlineConfig",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "fillOrder",
    inputs: [
      {
        name: "_orderId",
        type: "int256",
        internalType: "int256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "filledOrders",
    inputs: [
      {
        name: "orderId",
        type: "int256",
        internalType: "int256",
      },
    ],
    outputs: [
      {
        name: "orderId",
        type: "int256",
        internalType: "int256",
      },
      {
        name: "minReceived",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "nonce",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "user",
        type: "address",
        internalType: "address",
      },
      {
        name: "inputToken",
        type: "address",
        internalType: "address",
      },
      {
        name: "deposit",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "openDeadline",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "fillDeadline",
        type: "uint32",
        internalType: "uint32",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "institutionToCustody",
    inputs: [
      {
        name: "institution",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "custody",
        type: "address",
        internalType: "address",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "markOrderAsFilled",
    inputs: [
      {
        name: "_orderId",
        type: "int256",
        internalType: "int256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "nonces",
    inputs: [
      {
        name: "owner",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "openDeadlineConfig",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "orderStatus",
    inputs: [
      {
        name: "orderId",
        type: "int256",
        internalType: "int256",
      },
    ],
    outputs: [
      {
        name: "status",
        type: "uint8",
        internalType: "enum Settler.OrderStatus",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "orders",
    inputs: [
      {
        name: "",
        type: "int256",
        internalType: "int256",
      },
    ],
    outputs: [
      {
        name: "orderId",
        type: "int256",
        internalType: "int256",
      },
      {
        name: "minReceived",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "nonce",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "user",
        type: "address",
        internalType: "address",
      },
      {
        name: "inputToken",
        type: "address",
        internalType: "address",
      },
      {
        name: "deposit",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "openDeadline",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "fillDeadline",
        type: "uint32",
        internalType: "uint32",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "owner",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "pause",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "paused",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "removeInstitution",
    inputs: [
      {
        name: "_institution",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "renounceOwnership",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setDeviation",
    inputs: [
      {
        name: "_deviation",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setFillDeadlineConfig",
    inputs: [
      {
        name: "_fillDeadlineConfig",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setMarketMakerStatus",
    inputs: [
      {
        name: "_marketMaker",
        type: "address",
        internalType: "address",
      },
      {
        name: "_allowed",
        type: "bool",
        internalType: "bool",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setOpenDeadlineConfig",
    inputs: [
      {
        name: "_openDeadlineConfig",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "takeOrder",
    inputs: [
      {
        name: "_orderId",
        type: "int256",
        internalType: "int256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "transferOwnership",
    inputs: [
      {
        name: "newOwner",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "unpause",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "updateOrderStatus",
    inputs: [
      {
        name: "_orderId",
        type: "int256",
        internalType: "int256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "usedNonces",
    inputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "event",
    name: "OrderCancelled",
    inputs: [
      {
        name: "orderId",
        type: "int256",
        indexed: false,
        internalType: "int256",
      },
      {
        name: "user",
        type: "address",
        indexed: false,
        internalType: "address",
      },
      {
        name: "nonce",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "OrderCreated",
    inputs: [
      {
        name: "orderId",
        type: "int256",
        indexed: false,
        internalType: "int256",
      },
      {
        name: "user",
        type: "address",
        indexed: false,
        internalType: "address",
      },
      {
        name: "nonce",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "minReceived",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "inputToken",
        type: "address",
        indexed: false,
        internalType: "address",
      },
      {
        name: "amount",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "openDeadline",
        type: "uint32",
        indexed: false,
        internalType: "uint32",
      },
      {
        name: "fillDeadline",
        type: "uint32",
        indexed: false,
        internalType: "uint32",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "OrderFilled",
    inputs: [
      {
        name: "orderId",
        type: "int256",
        indexed: false,
        internalType: "int256",
      },
      {
        name: "marketMaker",
        type: "address",
        indexed: false,
        internalType: "address",
      },
      {
        name: "nonce",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "OrderTaken",
    inputs: [
      {
        name: "orderId",
        type: "int256",
        indexed: false,
        internalType: "int256",
      },
      {
        name: "user",
        type: "address",
        indexed: false,
        internalType: "address",
      },
      {
        name: "nonce",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "OwnershipTransferred",
    inputs: [
      {
        name: "previousOwner",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "newOwner",
        type: "address",
        indexed: true,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "Paused",
    inputs: [
      {
        name: "account",
        type: "address",
        indexed: false,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "Unpaused",
    inputs: [
      {
        name: "account",
        type: "address",
        indexed: false,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    type: "error",
    name: "DeviationTooHigh",
    inputs: [],
  },
  {
    type: "error",
    name: "EnforcedPause",
    inputs: [],
  },
  {
    type: "error",
    name: "ExpectedPause",
    inputs: [],
  },
  {
    type: "error",
    name: "InvalidAccountNonce",
    inputs: [
      {
        name: "account",
        type: "address",
        internalType: "address",
      },
      {
        name: "currentNonce",
        type: "uint256",
        internalType: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "NotOrderOwner",
    inputs: [],
  },
  {
    type: "error",
    name: "OnlyAllowedInstitutions",
    inputs: [],
  },
  {
    type: "error",
    name: "OnlyAllowedMarketMakers",
    inputs: [],
  },
  {
    type: "error",
    name: "OnlyGuardian",
    inputs: [],
  },
  {
    type: "error",
    name: "OrderExpired",
    inputs: [],
  },
  {
    type: "error",
    name: "OrderIsFilling",
    inputs: [],
  },
  {
    type: "error",
    name: "OrderNotExpired",
    inputs: [],
  },
  {
    type: "error",
    name: "OrderNotFilled",
    inputs: [],
  },
  {
    type: "error",
    name: "OrderNotFilling",
    inputs: [],
  },
  {
    type: "error",
    name: "OrderNotOpen",
    inputs: [],
  },
  {
    type: "error",
    name: "OwnableInvalidOwner",
    inputs: [
      {
        name: "owner",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    type: "error",
    name: "OwnableUnauthorizedAccount",
    inputs: [
      {
        name: "account",
        type: "address",
        internalType: "address",
      },
    ],
  },
] as const;

export type SettlerContract = typeof SettlerABI;
