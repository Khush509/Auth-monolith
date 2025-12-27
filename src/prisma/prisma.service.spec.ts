import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
    let service: PrismaService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [PrismaService],
        }).compile();

        service = module.get<PrismaService>(PrismaService);

        // Mock the $connect and $disconnect methods to avoid actual DB connections in tests
        jest.spyOn(service, '$connect').mockResolvedValue();
        jest.spyOn(service, '$disconnect').mockResolvedValue();
    });

    afterEach(async () => {
        await service.onModuleDestroy();
        jest.restoreAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    it('should connect to the database on module init', async () => {
        await service.onModuleInit();
        expect(service.$connect).toHaveBeenCalled();
    });

    it('should disconnect from the database on module destroy', async () => {
        await service.onModuleDestroy();
        expect(service.$disconnect).toHaveBeenCalled();
    });
});
