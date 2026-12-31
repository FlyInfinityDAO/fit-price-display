/* Minimal ABI surface required by the daily-leagues portal.
   Source contract: FlyInfinityDAO/FlyInfinity-Contracts/contracts/Fly_Infinity_Game.sol
   Never add a private key or result-signing secret to this file. */
window.FI_DAILY_LEAGUE_ABI = Object.freeze({
  network100: [
    "function Fly_Infinity_Games_Contract() view returns (address)",
    "function gameContract() view returns (address)",
    "function Set_Game_Contract(address newGameAddress)",
    "function Owner_Exists(address wallet) view returns (bool)",
    "function Add_Approve_USDT() view returns (address)"
  ],
  game: [
    "function UNIT() view returns (uint256)",
    "function MAX_LIFETIME_PRIZE() view returns (uint256)",
    "function REGISTRATION_OPEN_UTC() view returns (uint256)",
    "function REGISTRATION_CLOSE_UTC() view returns (uint256)",
    "function START_LEAGUE_WINDOW_END_UTC() view returns (uint256)",
    "function GAME_CHESS() view returns (uint8)",
    "function GAME_BACKGAMMON() view returns (uint8)",
    "function GAME_HAKAM() view returns (uint8)",
    "function GAME_LUDO() view returns (uint8)",
    "function GAME_SNAKES_AND_LADDERS() view returns (uint8)",
    "function GAME_EIGHT_BALL() view returns (uint8)",
    "function GAME_SNOOKER() view returns (uint8)",
    "function FITD() view returns (address)",
    "function Developers100() view returns (address)",
    "function Key_Rotation_Authority() view returns (address)",
    "function Result_Signer() view returns (address)",
    "function Next_League_ID() view returns (uint256)",
    "function Daily_Candidate_Count(uint64 utcDay) view returns (uint64)",
    "function Daily_Candidate_Set_Hash(uint64 utcDay) view returns (bytes32)",
    "function Daily_Start_Attempted(uint64 utcDay) view returns (bool)",
    "function League_For_Day(uint64 utcDay) view returns (uint256)",
    "function Leagues(uint256 leagueId) view returns (uint64 utcDay,uint64 candidateCount,uint64 startedAt,uint64 finalizedAt,uint8 gameId,uint8 capacity,uint8 playersPerMatch,uint8 selectedCount,uint8 status,uint256 prizePool,uint256 resultNonce,bytes32 candidateSetHash,bytes32 rosterHash,bytes32 randomSeed,bytes32 rulesHash,bytes32 resultHash,address recipientOne,address recipientTwo)",
    "function Get_Today_UTC_Info() view returns (uint64 utcDay,uint8 weekdayMondayZero,uint8 gameId,uint256 registrationOpensAt,uint256 registrationClosesAt,uint256 startWindowClosesAt)",
    "function Get_Game_Config(uint8 gameId) view returns (uint8 capacity,uint8 playersPerMatch,bytes32 rulesHash)",
    "function Get_Daily_Candidates(uint64 utcDay,uint64 start,uint64 count) view returns (tuple(address wallet,uint64 ownerId)[] page)",
    "function Get_League_Players(uint256 leagueId) view returns (address[] players)",
    "function Get_League_Player_Owner_IDs(uint256 leagueId) view returns (uint64[])",
    "function Get_Prize_Accounting() view returns (uint256 availableReserve,uint256 activeLeagueLiability,uint256 playerClaimLiability,uint256 accountedBalance,uint256 actualBalance,uint256 totalFundingReceived,uint256 totalPrizesAllocated,uint256 totalPrizesClaimed,uint256 totalRedirectedToRetirement)",
    "function Player_Account(address wallet) view returns (uint256 totalPrizeEarned,uint256 totalPrizeClaimed,uint256 totalLeaguesJoined,uint256 totalFirstPlaces,uint256 totalSecondPlaces,uint256 totalTeamWins)",
    "function Claimable_Prize(address wallet) view returns (uint256)",
    "function Is_League_Player(uint256 leagueId,address wallet) view returns (bool)",
    "function Available_Prize_Reserve() view returns (uint256)",
    "function Outstanding_League_Prize_Liability() view returns (uint256)",
    "function Player_Prize_Claim_Liability() view returns (uint256)",
    "function Register_For_Today()",
    "function Start_League() returns (uint256 leagueId)",
    "function Finalize_League_Selection(uint256 leagueId)",
    "function Sync_Funding()",
    "function Claim_Prize()",
    "function Set_Result_Signer(address newSigner)"
  ],
  erc20: [
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)",
    "function name() view returns (string)"
  ]
});
